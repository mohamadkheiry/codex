from __future__ import annotations

import asyncio
import threading
from concurrent.futures import ThreadPoolExecutor
from functools import partial

import pytest

from openai_codex.async_client import AsyncCodexClient
from openai_codex.errors import TransportClosedError
from openai_codex.models import Notification, UnknownNotification


def test_async_client_allows_concurrent_transport_calls() -> None:
    """Async wrappers should offload sync calls so concurrent awaits can overlap."""

    async def scenario() -> None:
        client = AsyncCodexClient()
        both_running = threading.Barrier(2, timeout=5)

        def fake_model_list(include_hidden: bool = False) -> bool:
            # Require both calls to be in flight, regardless of thread startup latency.
            both_running.wait()
            return include_hidden

        client._sync.model_list = fake_model_list  # type: ignore[method-assign]
        await asyncio.gather(client.model_list(), client.model_list())

    asyncio.run(scenario())


@pytest.mark.parametrize("kind", ["global", "login", "login_wait"])
@pytest.mark.parametrize("ready_before_cancel", [False, True])
def test_cancelled_notification_read_preserves_the_next_event(kind, ready_before_cancel):
    async def scenario():
        client = AsyncCodexClient()
        router = client._sync._router
        executor = ThreadPoolExecutor(max_workers=1)
        asyncio.get_running_loop().set_default_executor(executor)
        if kind == "global":
            event = client._sync._coerce_notification("fixture/ready", {})
            read = client.next_notification
        else:
            client.register_login_notifications("attempt")
            event = client._sync._coerce_notification(
                "account/login/completed", {"loginId": "attempt", "success": True}
            )
            if kind == "login_wait":
                read = partial(client.wait_for_login_completed, "attempt")
            else:
                read = partial(client.next_login_notification, "attempt")

        reader = asyncio.create_task(read())
        await asyncio.sleep(0)
        if ready_before_cancel:
            router.route_notification(event)
        reader.cancel()
        if not ready_before_cancel:
            router.route_notification(event)
        # Drain any worker before the event loop can resume the cancelled task.
        executor.submit(lambda: None).result(timeout=5)
        with pytest.raises(asyncio.CancelledError):
            await reader
        router.fail_all(TransportClosedError("end of stream"))
        assert await read() == (event.payload if kind == "login_wait" else event)

    asyncio.run(scenario())


def test_cancelled_reader_leaves_concurrent_reader_and_buffered_events_intact():
    async def scenario():
        client = AsyncCodexClient()
        router = client._sync._router
        first = asyncio.create_task(client.next_notification())
        second = asyncio.create_task(client.next_notification())
        await asyncio.sleep(0)
        first.cancel()
        with pytest.raises(asyncio.CancelledError):
            await first
        ready = client._sync._coerce_notification("fixture/ready", {})
        done = client._sync._coerce_notification("fixture/done", {})
        await asyncio.to_thread(router.route_notification, ready)
        router.route_notification(done)
        router.fail_all(TransportClosedError("end of stream"))
        assert await asyncio.wait_for(second, timeout=2) == ready
        assert await client.next_notification() == done
        with pytest.raises(TransportClosedError, match="end of stream"):
            await client.next_notification()

    asyncio.run(scenario())


def test_old_login_wait_cannot_consume_or_unregister_a_replacement():
    async def scenario():
        client = AsyncCodexClient()
        old = asyncio.create_task(client.wait_for_login_completed("attempt"))
        await asyncio.sleep(0)
        client.unregister_login_notifications("attempt")
        client.register_login_notifications("attempt")
        event = client._sync._coerce_notification(
            "account/login/completed", {"loginId": "attempt", "success": True}
        )
        client._sync._router.route_notification(event)
        with pytest.raises(TransportClosedError, match="Login subscription closed"):
            await asyncio.wait_for(old, timeout=2)
        assert await asyncio.wait_for(client.next_login_notification("attempt"), timeout=2) == event

    asyncio.run(scenario())


def test_idle_notification_reads_leave_the_executor_available_for_close():
    async def scenario():
        asyncio.get_running_loop().set_default_executor(ThreadPoolExecutor(max_workers=1))
        client = AsyncCodexClient()
        readers = [
            asyncio.create_task(client.next_notification()),
            asyncio.create_task(client.wait_for_login_completed("attempt")),
        ]
        try:
            await asyncio.sleep(0)
            await asyncio.wait_for(client.close(), timeout=2)
        finally:
            client._sync._router.fail_all(TransportClosedError("shutdown"))
            for reader in readers:
                with pytest.raises(TransportClosedError, match="shutdown"):
                    await reader

    asyncio.run(scenario())


@pytest.mark.parametrize(
    "read", [AsyncCodexClient.next_turn_notification, AsyncCodexClient.wait_for_turn_completed]
)
@pytest.mark.parametrize("ready_before_cancel", [False, True])
def test_cancelled_read_preserves_the_registered_turn(read, ready_before_cancel):
    client = AsyncCodexClient()
    router = client._sync._router
    completed = client._sync._coerce_notification(
        "turn/completed",
        {
            "threadId": "thread-1",
            "turn": {"id": "turn-1", "items": [], "status": "completed"},
        },
    )

    async def cancel_read():
        client.register_turn_notifications("turn-1")
        event = Notification(
            method="unknown/direct",
            payload=UnknownNotification(params={"turnId": "turn-1"}),
        )
        router.route_notification(event)
        assert await asyncio.wait_for(client.next_turn_notification("turn-1"), timeout=2) == event
        reader = asyncio.create_task(read(client, "turn-1"))
        # Queue work behind the read so cancellation reaches a waiting reader.
        await asyncio.create_task(asyncio.to_thread(lambda: None))
        if ready_before_cancel:
            router.route_notification(completed)
        reader.cancel()
        with pytest.raises(asyncio.CancelledError):
            await reader
        if not ready_before_cancel:
            router.route_notification(completed)

    async def finish():
        result = await asyncio.wait_for(client.next_turn_notification("turn-1"), timeout=2)
        assert result == completed
        client.unregister_turn_notifications("turn-1")
        with pytest.raises(RuntimeError, match="not registered"):
            await asyncio.wait_for(client.next_turn_notification("turn-1"), timeout=2)

    # Closing the first loop drains any abandoned worker before the next read.
    asyncio.run(cancel_read())
    asyncio.run(finish())


def test_cancelled_wait_releases_its_implicit_registration():
    async def scenario():
        client = AsyncCodexClient()
        reader = asyncio.create_task(client.wait_for_turn_completed("turn-1"))
        await asyncio.create_task(asyncio.to_thread(lambda: None))
        reader.cancel()
        try:
            with pytest.raises(asyncio.CancelledError):
                await reader
            with pytest.raises(RuntimeError, match="not registered"):
                await asyncio.wait_for(client.next_turn_notification("turn-1"), timeout=2)
        finally:
            client.unregister_turn_notifications("turn-1")

    asyncio.run(scenario())
