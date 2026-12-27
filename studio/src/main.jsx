import React, { useEffect, useRef, useState } from "react";
import { QrCode, Unlink } from "lucide-react";
import "./qr-lib.js";
import "./link-ui.js";
import "./session-link.js";
import "./link-ui.css";
import "./session-link.css";
import { createRoot } from "react-dom/client";
import {
  PanelLeft,
  PanelRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Square,
  SquarePen,
  Search,
  Settings2,
  Folder,
  FolderOpen,
  FileDiff,
  FolderPlus,
  FolderGit2,
  FileText,
  ChevronDown,
  Plus,
  Monitor,
  Shield,
  GitBranch,
  X,
  Pin,
  PinOff,
  Check,
  CodeXml,
  ListChecks,
  Bug,
  Sun,
  Moon,
  RefreshCw,
  LoaderCircle,
  PencilLine,
  LetterText,
} from "lucide-react";
import { api, get, save, label, timeAgo, upsert } from "./data";
import { Mark, Icon, Dialog, Changes, Message, Approval } from "./views";
import "./style.css";
import ModelPicker from "./ModelPicker";

const prompts = [
  [
    CodeXml,
    "Explain this codebase",
    "Walk me through this codebase. Where should I start, and how do the main parts fit together?",
  ],
  [
    Bug,
    "Find a bug",
    "Look for a reproducible functional bug in this project. Explain its impact and suggest a focused test and fix.",
  ],
  [
    ListChecks,
    "Review changes",
    "Review my uncommitted changes for correctness and regressions. Prioritize findings by impact and cite the relevant files.",
  ],
];
const choices = [
  ["system", "System", Monitor],
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
];
const mobile = () => window.matchMedia("(max-width: 767px)").matches;
function App() {
  const [project, setProject] = useState({});
  const [projects, setProjects] = useState(() => get("projects", []));
  const [threads, setThreads] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [pinned, pin] = useState(() => get("pinned", []));
  const [models, setModels] = useState([]);
  const [model, chooseModel] = useState(() => get("model", ""));
  const [effort, setEffort] = useState(() => get("effort", ""));
  const [tier, setTier] = useState(() => get("tier", ""));
  const [theme, setTheme] = useState(() => get("theme", "system"));
  const [current, select] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [write, setWrite] = useState(false);
  const [requests, queue] = useState([]);
  const [text, setText] = useState("");
  const [files, attach] = useState([]);
  const [error, setError] = useState("");
  const [menu, pop] = useState("");
  const [modal, show] = useState("");
  const [query, filter] = useState("");
  const [path, setPath] = useState("");
  const [panel, toggle] = useState(false);
  const [sidebar, expand] = useState(() => !mobile());
  const [expanded, setExpanded] = useState(true);
  const [history, setHistory] = useState({ list: [null], index: 0 });
  const [revision, rev] = useState(0);
  const input = useRef(),
    upload = useRef(),
    log = useRef(),
    epoch = useRef(0),
    readId = useRef(0),
    follow = useRef(true);
  const active =
    models.find((x) => x.model === model) ||
    models.find((x) => x.default) ||
    models[0];
  const level = active?.efforts.includes(effort) ? effort : active?.effort;
  const fast = !!active?.fastTier && (tier ? tier === "fast" : active.fast);
  const title = threads.find((t) => t.id === current)?.title;
  const [linked, setLinked] = useState(false);
  const linkRef = useRef();
  linkRef.current = {
    submit,
    items,
    ready:
      connected &&
      !!active &&
      !busy &&
      !loading &&
      !modal &&
      !requests.length &&
      !text &&
      !files.length,
  };
  function linkDevice() {
    window.StudioSession.open({
      title: title || "New chat",
      canHost: connected && !!active && !busy && !loading,
      transport: (b) => window.studioDesktop.pair(b),
      mark: setLinked,
      available: () => linkRef.current.ready,
      submit: (t) => linkRef.current.submit(t),
      snapshot: () =>
        linkRef.current.items.flatMap((m) => {
          if (m.type === "userMessage")
            return [
              {
                role: "user",
                text: (m.content || [])
                  .filter((c) => c.type === "text")
                  .map((c) => c.text)
                  .join("\n"),
              },
            ];
          if (m.type === "agentMessage")
            return [{ role: "assistant", text: m.text }];
          return [];
        }),
    });
  }
  const { cwd, branch } = project;
  const warn = (e) => setError(e.message || String(e));
  function dialog(name) {
    pop("");
    filter("");
    setPath("");
    show(name);
  }
  function menuClick(name) {
    pop((v) => (v === name ? "" : name));
  }
  function clear() {
    window.StudioSession.stop();
    setItems([]);
    select(null);
    setText("");
    attach([]);
    setError("");
    queue([]);
    setLoading(false);
    follow.current = true;
    readId.current++;
  }
  async function list(cwd, token, after) {
    const { list, cursor } = await api("threads", { cwd, cursor: after });
    if (epoch.current === token) {
      setThreads((old) =>
        after
          ? [...old, ...list.filter((t) => !old.some((o) => o.id === t.id))]
          : list,
      );
      setCursor(cursor);
    }
  }
  async function open(path) {
    if (busy) return;
    const token = ++epoch.current;
    setError("");
    show("");
    pop("");
    setLoading(true);
    try {
      const p = await api("project", { cwd: path });
      if (token !== epoch.current) return;
      clear();
      setHistory({ list: [null], index: 0 });
      setWrite(false);
      setConnected(false);
      setProject(p);
      setExpanded(true);
      setThreads([]);
      setCursor(null);
      setModels([]);
      setProjects((old) =>
        [p.cwd, ...old.filter((d) => d !== p.cwd)].slice(0, 12),
      );
      if (mobile()) expand(false);
      await Promise.all([
        list(p.cwd, token),
        api("models", { cwd: p.cwd }).then((data) => {
          if (token === epoch.current) {
            setModels(data);
            setConnected(true);
          }
        }),
      ]);
    } catch (e) {
      if (token === epoch.current) {
        warn(e);
        setLoading(false);
      }
    }
  }
  async function folder() {
    if (busy) return;
    if (project.desktop) {
      try {
        const p = await api("folder");
        if (p.path) open(p.path);
      } catch (e) {
        warn(e);
      }
    } else dialog("project");
  }
  function record(id) {
    setHistory((h) =>
      h.list[h.index] === id
        ? h
        : { list: [...h.list.slice(0, h.index + 1), id], index: h.index + 1 },
    );
  }
  async function go(id = null, index) {
    if (busy) return;
    if (index !== undefined) setHistory((h) => ({ ...h, index }));
    else record(id);
    show("");
    pop("");
    clear();
    select(id);
    if (mobile()) expand(false);
    if (!id) {
      requestAnimationFrame(() => input.current?.focus());
      return;
    }
    const r = readId.current;
    setLoading(true);
    try {
      const data = await api("read", { id, cwd });
      if (r === readId.current) setItems(data.items);
    } catch (e) {
      if (r === readId.current) warn(e);
    } finally {
      if (r === readId.current) setLoading(false);
    }
  }
  async function submit(remote) {
    const entry = typeof remote === "string" ? remote : text;
    if (!connected || busy || loading || !entry.trim()) return;
    const body =
      entry.trim() +
      files
        .map((f) => "\n\n--- Attached text file: " + f.name + " ---\n" + f.text)
        .join("");
    if (body.length > 250000)
      return warn(Error("Message too large. Remove a file and try again."));
    const prevText = text,
      prevFiles = files;
    let id;
    follow.current = true;
    setText("");
    attach([]);
    setBusy(true);
    setError("");
    pop("");
    const user = {
      type: "userMessage",
      id: crypto.randomUUID(),
      content: [{ type: "text", text: body }],
    };
    setItems((items) => [...items, user]);
    window.StudioSession.relay("user", entry.trim());
    const replies = new Map();
    let failed = false;
    try {
      await api(
        "send",
        {
          cwd,
          id: current,
          model: active?.model,
          effort: level,
          tier: active?.fastTier
            ? fast
              ? active.fastTier
              : "default"
            : undefined,
          text: body,
          write,
        },
        (event) => {
          if (event.type === "thread") {
            id = event.id;
            select(id);
            record(id);
            setThreads((t) => [
              {
                id,
                title: title || body.split("\n")[0].slice(0, 75),
                updated: Date.now() / 1000,
              },
              ...t.filter((x) => x.id !== id),
            ]);
          }
          if (event.type === "delta")
            replies.set(event.id, (replies.get(event.id) || "") + event.text);
          if (
            event.type === "item" &&
            event.item.type === "agentMessage" &&
            event.item.text
          )
            replies.set(event.item.id, event.item.text);
          if (event.type === "delta")
            setItems((old) =>
              upsert(old, {
                type: "agentMessage",
                id: event.id,
                text:
                  (old.find((i) => i.id === event.id)?.text || "") + event.text,
              }),
            );
          if (event.type === "item") setItems((old) => upsert(old, event.item));
          if (event.type === "approval") queue((old) => [...old, event]);
          if (event.type === "resolved")
            queue((old) => old.filter((r) => r.id !== event.id));
          if (event.type === "done" && event.error) {
            failed = true;
            setError(event.error);
          }
        },
      );
    } catch (e) {
      failed = true;
      if (!id) {
        setText(prevText);
        attach(prevFiles);
        setItems((old) => old.filter((i) => i.id !== user.id));
      }
      warn(e);
    } finally {
      for (const reply of replies.values())
        window.StudioSession.relay("assistant", reply);
      window.StudioSession.relay(
        failed ? "error" : "status",
        failed
          ? "The host could not complete this request. Check the host."
          : "Ready",
      );
      queue([]);
      setBusy(false);
      rev((n) => n + 1);
    }
  }
  async function answer(accept) {
    const request = requests[0].id;
    try {
      await api("answer", { cwd, id: current, request, accept });
      queue((old) => old.filter((x) => x.id !== request));
    } catch (e) {
      warn(e);
    }
  }
  async function addFiles(list) {
    if (!list.length) return;
    try {
      const next = [...files];
      if (list.length + next.length > 6)
        throw Error("Attach up to six text files.");
      for (const f of list) {
        if (f.size > 150000) throw Error(f.name + " exceeds 150 KB.");
        const text = await f.text();
        if (text.includes("\0") || text.includes("\uFFFD"))
          throw Error("Attach UTF-8 text files only.");
        next.push({ name: f.name, text });
      }
      attach(next);
    } catch (e) {
      warn(e);
    }
  }
  function togglePin(id) {
    pin((ids) =>
      ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
    );
  }
  useEffect(() => {
    document.documentElement.dataset.os =
      window.studioDesktop?.platform || "web";
    open("");
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    save("theme", theme);
    save("model", model);
    save("effort", effort);
    save("tier", tier);
    save("pinned", pinned);
    save("projects", projects);
  }, [theme, model, effort, tier, pinned, projects]);
  useEffect(() => {
    const mq = matchMedia("(max-width:767px)");
    const resize = () => expand(!mq.matches);
    mq.addEventListener("change", resize);
    return () => mq.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (
        document.querySelector("#cslink-dialog[open],.studio-pair-modal[open]")
      )
        return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!busy) dialog("search");
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        go();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        expand((x) => !x);
      }
      if (e.key === "Escape") {
        if (menu) pop("");
        else if (!modal) {
          if (panel) toggle(false);
          else if (mobile()) expand(false);
        }
      }
    };
    const click = (e) => {
      if (!e.target.closest(".control")) pop("");
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  });
  useEffect(() => {
    if (input.current) {
      const el = input.current;
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 175) + "px";
    }
  }, [text]);
  useEffect(() => {
    if (log.current && follow.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [items, busy, loading]);
  const matches = threads.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()),
  );
  const pinnedHere = threads.filter((t) => pinned.includes(t.id));
  const tabs = (
    <>
      <Icon title="Toggle sidebar (Ctrl+B)" onClick={() => expand(!sidebar)}>
        <PanelLeft />
      </Icon>
      <Icon
        title="Back"
        disabled={busy || history.index === 0}
        onClick={() => go(history.list[history.index - 1], history.index - 1)}
      >
        <ArrowLeft />
      </Icon>
      <Icon
        title="Forward"
        disabled={busy || history.index === history.list.length - 1}
        onClick={() => go(history.list[history.index + 1], history.index + 1)}
      >
        <ArrowRight />
      </Icon>
    </>
  );
  const row = (t) => (
    <div key={t.id} className={"row " + (current === t.id ? "chosen" : "")}>
      <button
        className="thread"
        onClick={() => go(t.id)}
        disabled={busy}
        title={t.title}
      >
        <bdi>{t.title}</bdi>
        <small>{timeAgo(t.updated)}</small>
      </button>
      <Icon
        title={pinned.includes(t.id) ? "Unpin chat" : "Pin chat"}
        onClick={() => togglePin(t.id)}
      >
        {pinned.includes(t.id) ? <PinOff /> : <Pin />}
      </Icon>
    </div>
  );
  return (
    <main
      className={
        (sidebar ? "withSide " : "") +
        (panel ? "withPanel " : "") +
        (project.desktop ? "desktop" : "")
      }
    >
      {sidebar && (
        <button
          className="scrim"
          onClick={() => expand(false)}
          aria-label="Dismiss sidebar"
        />
      )}
      {sidebar && (
        <aside className="sidebar">
          <div className="top">{tabs}</div>
          <nav>
            <button onClick={() => go()} disabled={busy}>
              <SquarePen />
              New chat<kbd>Ctrl N</kbd>
            </button>
            <button onClick={() => dialog("search")} disabled={busy}>
              <Search />
              Search<kbd>Ctrl K</kbd>
            </button>
            <button
              onClick={() => {
                toggle(!panel);
                if (mobile()) expand(false);
              }}
            >
              <FileDiff />
              Changes
            </button>
          </nav>
          <div className="scroll">
            {pinnedHere.length > 0 && (
              <>
                <h2>Pinned</h2>
                {pinnedHere.map(row)}
              </>
            )}
            <h2>
              Projects
              <span className="grow" />
              <Icon title="Open project" onClick={folder} disabled={busy}>
                <FolderPlus />
              </Icon>
            </h2>
            {projects.map((d) =>
              d === cwd ? (
                <React.Fragment key={d}>
                  <div className="project">
                    <button title={cwd} onClick={() => setExpanded(!expanded)}>
                      {expanded ? <FolderOpen /> : <Folder />}
                      <bdi>{project.name}</bdi>
                    </button>
                    <Icon
                      title="New chat in project"
                      disabled={busy}
                      onClick={() => go()}
                    >
                      <SquarePen />
                    </Icon>
                  </div>
                  {expanded && (
                    <div className="indent">
                      {threads.filter((t) => !pinned.includes(t.id)).map(row)}
                      {cursor && (
                        <button
                          className="more"
                          onClick={() =>
                            list(cwd, epoch.current, cursor).catch(warn)
                          }
                        >
                          Show more
                        </button>
                      )}
                      {!threads.length && (
                        <button
                          className="more"
                          disabled={busy}
                          onClick={() => go()}
                        >
                          New chat
                        </button>
                      )}
                    </div>
                  )}
                </React.Fragment>
              ) : (
                <div key={d} className="project">
                  <button title={d} disabled={busy} onClick={() => open(d)}>
                    <Folder />
                    <bdi>{label(d)}</bdi>
                  </button>
                  <Icon
                    title="Remove from sidebar"
                    onClick={() =>
                      setProjects((old) => old.filter((x) => x !== d))
                    }
                  >
                    <X />
                  </Icon>
                </div>
              ),
            )}
          </div>
          {window.studioDesktop?.pair && (
            <button
              className="settings"
              onClick={linkDevice}
              disabled={!linked && (busy || loading)}
            >
              {linked ? <Unlink color="#3899ff" /> : <QrCode />}
              {linked ? "Disconnect device" : "Link devices"}
            </button>
          )}
          <button className="settings" onClick={() => dialog("settings")}>
            <Settings2 />
            Settings
          </button>
        </aside>
      )}
      <section className="workspace">
        <div className="top">
          {!sidebar && tabs}
          <bdi>{current ? title || "Chat" : "New chat"}</bdi>
          {current && (
            <Icon
              title={pinned.includes(current) ? "Unpin chat" : "Pin chat"}
              onClick={() => togglePin(current)}
            >
              {pinned.includes(current) ? <PinOff /> : <Pin />}
            </Icon>
          )}
          <span className="grow" />
          {window.studioDesktop?.pair && (
            <Icon
              title={linked ? "Disconnect device" : "Link devices"}
              onClick={linkDevice}
              disabled={!linked && (busy || loading)}
            >
              {linked ? <Unlink color="#3899ff" /> : <QrCode />}
            </Icon>
          )}
          <button className="open" onClick={folder} disabled={busy}>
            <FolderOpen />
            Open
          </button>
          <Icon title="Review changes" onClick={() => toggle(!panel)}>
            <PanelRight />
          </Icon>
        </div>
        <div
          className={"canvas " + (current || items.length ? "chat" : "start")}
        >
          {(current || items.length > 0) && (
            <div
              className="log"
              ref={log}
              onScroll={(e) => {
                const el = e.currentTarget;
                follow.current =
                  el.scrollHeight - el.scrollTop - el.clientHeight < 80;
              }}
            >
              <div className="wrap">
                {items.map((i) => (
                  <Message item={i} key={i.id} />
                ))}
                {(busy || loading) && (
                  <div className="busy">
                    <LoaderCircle />
                    {loading
                      ? "Loading chat…"
                      : requests.length
                        ? "Waiting for approval"
                        : "Working…"}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="wrap compose">
            {!current && !items.length && (
              <div className="welcome">
                <Mark size={39} />
                <h1>What should we build?</h1>
                <button
                  className="location"
                  disabled={busy}
                  onClick={() => dialog("switch")}
                >
                  <FolderGit2 />
                  <bdi>{project.name || "Choose project"}</bdi>
                  <ChevronDown />
                </button>
              </div>
            )}
            {error && (
              <div className="notice" role="alert">
                <div dir="auto">{error}</div>
                {!busy && (
                  <Icon title="Reconnect" onClick={() => open(cwd)}>
                    <RefreshCw />
                  </Icon>
                )}
                <Icon title="Dismiss" onClick={() => setError("")}>
                  <X />
                </Icon>
              </div>
            )}
            {requests[0] && <Approval request={requests[0]} answer={answer} />}
            <div
              className="composer"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addFiles(Array.from(e.dataTransfer.files));
              }}
            >
              {!!files.length && (
                <div className="files">
                  {files.map((f, i) => (
                    <button
                      key={i}
                      onClick={() => attach(files.filter((_, k) => k !== i))}
                    >
                      <FileText />
                      {f.name}
                      <X />
                    </button>
                  ))}
                </div>
              )}
              <textarea
                autoFocus
                aria-label="Message Codex"
                rows={1}
                placeholder={
                  current
                    ? "Ask for follow-up changes"
                    : "Ask Codex anything, or drop text files here"
                }
                dir="auto"
                value={text}
                ref={input}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              <div className="actions">
                <input
                  type="file"
                  ref={upload}
                  multiple
                  hidden
                  onChange={(e) => {
                    addFiles(Array.from(e.target.files));
                    e.target.value = "";
                  }}
                />
                <Icon
                  title="Attach text files"
                  onClick={() => upload.current.click()}
                >
                  <Plus />
                </Icon>
                <div className="control">
                  <button
                    title="Permissions"
                    aria-label="Permissions"
                    onClick={() => menuClick("permissions")}
                    disabled={busy}
                  >
                    {write ? <PencilLine /> : <Shield />}
                    <span className="permission">
                      {write ? "Workspace write" : "Read only"}
                    </span>
                    <ChevronDown />
                  </button>
                  {menu === "permissions" && (
                    <div className="popup left">
                      <h3>Permissions</h3>
                      {[
                        [false, "Read only", "Read files and suggest changes."],
                        [
                          true,
                          "Workspace write",
                          "Allow edits in this project.",
                        ],
                      ].map(([value, name, note]) => (
                        <button
                          key={name}
                          onClick={() => {
                            setWrite(value);
                            pop("");
                          }}
                        >
                          <span>
                            {name}
                            <small>{note}</small>
                          </span>
                          {write === value && <Check />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="grow" />
                <ModelPicker
                  active={active}
                  models={models}
                  level={level}
                  fast={fast}
                  busy={busy}
                  connected={connected}
                  open={menu === "model"}
                  toggle={() => menuClick("model")}
                  onEffort={setEffort}
                  onFast={() => setTier(fast ? "default" : "fast")}
                  onModel={(next) => {
                    chooseModel(next.model);
                    setEffort(next.efforts.includes(level) ? level : "");
                  }}
                  onReset={() => {
                    chooseModel("");
                    setEffort("");
                    setTier("");
                  }}
                />
                {busy ? (
                  <button
                    className="send"
                    disabled={!current}
                    aria-label="Stop"
                    onClick={() =>
                      api("stop", { id: current, cwd }).catch(warn)
                    }
                  >
                    <Square size={13} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    className="send"
                    title="Send"
                    aria-label="Send"
                    disabled={!connected || !text.trim() || loading}
                    onClick={submit}
                  >
                    <ArrowUp />
                  </button>
                )}
              </div>
            </div>
            <div className="under">
              <button
                disabled={busy}
                title={cwd}
                onClick={() => dialog("switch")}
              >
                <Monitor />
                Local
                <ChevronDown />
              </button>
              {branch && (
                <button onClick={() => toggle(!panel)} title="View changes">
                  <GitBranch />
                  <bdi>{branch}</bdi>
                </button>
              )}
            </div>
            {!current && !items.length && (
              <div className="prompts">
                {prompts.map(([Glyph, name, prompt]) => (
                  <button
                    key={name}
                    onClick={() => {
                      setText(prompt);
                      input.current.focus();
                    }}
                  >
                    <Glyph />
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      {panel && (
        <Changes
          project={project}
          close={() => toggle(false)}
          revision={revision}
        />
      )}
      {modal === "search" && (
        <Dialog title="Search chats" close={() => show("")}>
          <div className="find">
            <Search />
            <input
              autoFocus
              placeholder="Search in this project"
              value={query}
              onChange={(e) => filter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) go(matches[0].id);
              }}
            />
          </div>
          <div className="results">
            {matches.map((t) => (
              <button key={t.id} onClick={() => go(t.id)}>
                <LetterText />
                <bdi>{t.title}</bdi>
              </button>
            ))}
            {!matches.length && <p>No matching chats in this project.</p>}
            {cursor && (
              <button
                onClick={() => list(cwd, epoch.current, cursor).catch(warn)}
              >
                Load older chats
              </button>
            )}
          </div>
        </Dialog>
      )}
      {modal === "switch" && (
        <Dialog title="Choose project" close={() => show("")}>
          <div className="results">
            {projects.map((d) => (
              <button key={d} onClick={() => (d === cwd ? show("") : open(d))}>
                <Folder />
                <span>
                  {label(d)}
                  <small>{d}</small>
                </span>
                {cwd === d && <Check />}
              </button>
            ))}
            <button onClick={folder}>
              <FolderPlus />
              Open another folder
            </button>
          </div>
        </Dialog>
      )}
      {modal === "project" && (
        <Dialog title="Open project" close={() => show("")}>
          <p>Enter the full path of a local folder you trust.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              open(path.trim());
            }}
          >
            <input
              autoFocus
              required
              aria-label="Folder path"
              placeholder={cwd || "Folder path"}
              value={path}
              onChange={(e) => setPath(e.target.value)}
            />
            <footer>
              <button type="button" onClick={() => show("")}>
                Cancel
              </button>
              <button className="solid" disabled={!path.trim()}>
                Open project
              </button>
            </footer>
          </form>
        </Dialog>
      )}
      {modal === "settings" && (
        <Dialog title="Settings" close={() => show("")}>
          <h3>Appearance</h3>
          <div className="choices">
            {choices.map(([id, n, G]) => (
              <button
                className={theme === id ? "selected" : ""}
                key={id}
                onClick={() => setTheme(id)}
              >
                <G />
                {n}
              </button>
            ))}
          </div>
          <h3>Local connection</h3>
          <p className="status">
            <span className={connected ? "online" : ""} />
            {connected ? "Connected to Codex CLI" : "Codex CLI unavailable"}
          </p>
          <p>{cwd}</p>
          <footer>
            <small>Codex Studio · Independent client · 0.1.2</small>
            <button onClick={() => open(cwd)} disabled={busy}>
              Reconnect
            </button>
          </footer>
        </Dialog>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
