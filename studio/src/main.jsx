import "./i18n.js";
import React, { useEffect, useRef, useState } from "react";
import { QrCode, Unlink } from "lucide-react";
import "./qr-lib.js";
import "./link-ui.js";
import "./session-link.js";
import "./link-ui.css";
import "./session-link.css";
import { createRoot } from "react-dom/client";
import {
  CircleAlert,
  Globe2,
  MessageSquare,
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
import "./identity.css";
import "./style.css";
import ModelPicker from "./ModelPicker";
import { t } from "./strings";
import { version } from "../package.json";

window.StudioI18n.set(get("language", "en"));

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
  const [language, setLanguage] = useState(window.StudioI18n.lang);
  function changeLanguage(event) {
    const next = event.target.value;
    window.StudioI18n.set(next);
    setLanguage(next);
    save("language", next);
  }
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
      title: title || t("New chat"),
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
        if (f.size > 150000) return setError({ file: f.name });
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
  }, [text, language]);
  useEffect(() => {
    if (log.current && follow.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [items, busy, loading]);
  const matches = threads.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()),
  );
  const pinnedHere = threads.filter((t) => pinned.includes(t.id));
  const sidebarButton = (
    <Icon title={t("Toggle sidebar (Ctrl+B)")} onClick={() => expand(!sidebar)}>
      <PanelLeft />
    </Icon>
  );
  const navigation = (
    <div className="navigation">
      <Icon
        title={t("Back")}
        disabled={busy || history.index === 0}
        onClick={() => go(history.list[history.index - 1], history.index - 1)}
      >
        <ArrowLeft />
      </Icon>
      <Icon
        title={t("Forward")}
        disabled={busy || history.index === history.list.length - 1}
        onClick={() => go(history.list[history.index + 1], history.index + 1)}
      >
        <ArrowRight />
      </Icon>
    </div>
  );
  const row = (thread) => (
    <div
      key={thread.id}
      className={"row " + (current === thread.id ? "chosen" : "")}
    >
      <button
        className="thread"
        onClick={() => go(thread.id)}
        disabled={busy}
        title={thread.title}
      >
        <bdi>{thread.title}</bdi>
        <small>{timeAgo(thread.updated, language)}</small>
      </button>
      <Icon
        title={t(pinned.includes(thread.id) ? "Unpin chat" : "Pin chat")}
        onClick={() => togglePin(thread.id)}
      >
        {pinned.includes(thread.id) ? <PinOff /> : <Pin />}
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
          aria-label={t("Dismiss sidebar")}
        />
      )}
      {sidebar && (
        <aside className="sidebar">
          <div className="top">
            <div className="wordmark">
              <Mark />
              <bdi dir="ltr">
                Codex<span> Studio</span>
              </bdi>
            </div>
            <span className="grow" />
            {sidebarButton}
          </div>
          <nav>
            <button className="new-chat" onClick={() => go()} disabled={busy}>
              <SquarePen />
              {t("New chat")}
              <kbd dir="ltr">{t("Ctrl")} N</kbd>
            </button>
            <button onClick={() => dialog("search")} disabled={busy}>
              <Search />
              {t("Search")}
              <kbd dir="ltr">{t("Ctrl")} K</kbd>
            </button>
            <button
              aria-pressed={panel}
              onClick={() => {
                toggle(!panel);
                if (mobile()) expand(false);
              }}
            >
              <FileDiff />
              {t("Changes")}
            </button>
          </nav>
          <div className="scroll">
            {pinnedHere.length > 0 && (
              <>
                <h2>{t("Pinned")}</h2>
                {pinnedHere.map(row)}
              </>
            )}
            <h2>
              {t("Projects")}
              <span className="grow" />
              <Icon title={t("Open project")} onClick={folder} disabled={busy}>
                <FolderPlus />
              </Icon>
            </h2>
            {projects.map((d) =>
              d === cwd ? (
                <React.Fragment key={d}>
                  <div className="project active-project">
                    <button
                      aria-expanded={expanded}
                      title={cwd}
                      onClick={() => setExpanded(!expanded)}
                    >
                      {expanded ? <FolderOpen /> : <Folder />}
                      <bdi>{project.name}</bdi>
                    </button>
                    <Icon
                      title={t("New chat in project")}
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
                          {t("Show more")}
                        </button>
                      )}
                      {!threads.length && (
                        <button
                          className="more"
                          disabled={busy}
                          onClick={() => go()}
                        >
                          <MessageSquare /> {t("New chat")}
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
                    title={t("Remove from sidebar")}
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
          <div className="sidebar-bottom">
            {window.studioDesktop?.pair && (
              <button
                className="settings"
                onClick={linkDevice}
                disabled={!linked && (busy || loading)}
              >
                {linked ? <Unlink color="#3899ff" /> : <QrCode />}
                {t(linked ? "Disconnect device" : "Link devices")}
              </button>
            )}
            <button className="settings" onClick={() => dialog("settings")}>
              <Settings2 />
              {t("Settings")}
            </button>
          </div>
        </aside>
      )}
      <section className="workspace">
        <div className="top">
          {!sidebar && sidebarButton}
          {navigation}
          <bdi>{current ? title || t("Chat") : t("New chat")}</bdi>
          {current && (
            <Icon
              title={t(pinned.includes(current) ? "Unpin chat" : "Pin chat")}
              onClick={() => togglePin(current)}
            >
              {pinned.includes(current) ? <PinOff /> : <Pin />}
            </Icon>
          )}
          <span className="grow" />
          {window.studioDesktop?.pair && (
            <Icon
              title={t(linked ? "Disconnect device" : "Link devices")}
              onClick={linkDevice}
              disabled={!linked && (busy || loading)}
            >
              {linked ? <Unlink color="#3899ff" /> : <QrCode />}
            </Icon>
          )}
          <button className="open" onClick={folder} disabled={busy}>
            <FolderOpen />
            {t("Open")}
          </button>
          <Icon
            aria-pressed={panel}
            title={t("Review changes")}
            onClick={() => toggle(!panel)}
          >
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
                    {t(
                      loading
                        ? "Loading chat…"
                        : requests.length
                          ? "Waiting for approval"
                          : "Working…",
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="wrap compose">
            {!current && !items.length && (
              <div className="welcome">
                <div className="studio-art" aria-hidden="true" />
                <h1>{t("What should we build?")}</h1>
                <button
                  className="location"
                  disabled={busy}
                  onClick={() => dialog("switch")}
                >
                  <FolderGit2 />
                  <bdi>{project.name || t("Choose project")}</bdi>
                  <ChevronDown />
                </button>
              </div>
            )}
            {error && (
              <div className="notice" role="alert">
                <CircleAlert />
                <div dir="auto">
                  {error.file ? (
                    <>
                      <bdi>{error.file}</bdi> {t("exceeds 150 KB.")}
                    </>
                  ) : (
                    t(error)
                  )}
                </div>
                {!busy && (
                  <Icon title={t("Reconnect")} onClick={() => open(cwd)}>
                    <RefreshCw />
                  </Icon>
                )}
                <Icon title={t("Dismiss")} onClick={() => setError("")}>
                  <X />
                </Icon>
              </div>
            )}
            {requests[0] && <Approval request={requests[0]} answer={answer} />}
            <div
              className="composer"
              onDragOver={(e) => {
                e.preventDefault();
                if (e.dataTransfer.types.includes("Files"))
                  e.currentTarget.classList.add("drop-target");
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget))
                  e.currentTarget.classList.remove("drop-target");
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove("drop-target");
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
                      <bdi>{f.name}</bdi>
                      <X />
                    </button>
                  ))}
                </div>
              )}
              <textarea
                autoFocus
                aria-label={t("Message Codex")}
                rows={1}
                placeholder={t(
                  current
                    ? "Ask for follow-up changes"
                    : "Ask Codex anything, or drop text files here",
                )}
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
                  title={t("Attach text files")}
                  onClick={() => upload.current.click()}
                >
                  <Plus />
                </Icon>
                <div className="control">
                  <button
                    className={
                      write ? "permission-toggle writing" : "permission-toggle"
                    }
                    aria-expanded={menu === "permissions"}
                    title={t("Permissions")}
                    aria-label={t("Permissions")}
                    onClick={() => menuClick("permissions")}
                    disabled={busy}
                  >
                    {write ? <PencilLine /> : <Shield />}
                    <span className="permission">
                      {t(write ? "Workspace write" : "Read only")}
                    </span>
                    <ChevronDown />
                  </button>
                  {menu === "permissions" && (
                    <div className="popup left">
                      <h3>{t("Permissions")}</h3>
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
                          aria-pressed={write === value}
                          onClick={() => {
                            setWrite(value);
                            pop("");
                          }}
                        >
                          <span>
                            {t(name)}
                            <small>{t(note)}</small>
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
                    aria-label={t("Stop")}
                    onClick={() =>
                      api("stop", { id: current, cwd }).catch(warn)
                    }
                  >
                    <Square size={13} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    className="send"
                    title={t("Send")}
                    aria-label={t("Send")}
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
                {t("Local")}
                <ChevronDown />
              </button>
              {branch && (
                <button
                  onClick={() => toggle(!panel)}
                  title={t("View changes")}
                >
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
                      setText(t(prompt));
                      input.current.focus();
                    }}
                  >
                    <span className="prompt-icon">
                      <Glyph />
                    </span>
                    <span>{t(name)}</span>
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
        <Dialog title={t("Search chats")} close={() => show("")}>
          <div className="find">
            <Search />
            <input
              autoFocus
              placeholder={t("Search in this project")}
              dir="auto"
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
            {!matches.length && (
              <p>{t("No matching chats in this project.")}</p>
            )}
            {cursor && (
              <button
                onClick={() => list(cwd, epoch.current, cursor).catch(warn)}
              >
                {t("Load older chats")}
              </button>
            )}
          </div>
        </Dialog>
      )}
      {modal === "switch" && (
        <Dialog title={t("Choose project")} close={() => show("")}>
          <div className="results">
            {projects.map((d) => (
              <button
                key={d}
                aria-current={d === cwd}
                onClick={() => (d === cwd ? show("") : open(d))}
              >
                <Folder />
                <span>
                  <bdi>{label(d)}</bdi>
                  <small dir="ltr">{d}</small>
                </span>
                {cwd === d && <Check />}
              </button>
            ))}
            <button onClick={folder}>
              <FolderPlus />
              {t("Open another folder")}
            </button>
          </div>
        </Dialog>
      )}
      {modal === "project" && (
        <Dialog title={t("Open project")} close={() => show("")}>
          <p>{t("Enter the full path of a local folder you trust.")}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              open(path.trim());
            }}
          >
            <input
              autoFocus
              required
              aria-label={t("Folder path")}
              dir={path || cwd ? "ltr" : "auto"}
              placeholder={cwd || t("Folder path")}
              value={path}
              onChange={(e) => setPath(e.target.value)}
            />
            <footer>
              <button type="button" onClick={() => show("")}>
                {t("Cancel")}
              </button>
              <button className="solid" disabled={!path.trim()}>
                {t("Open project")}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
      {modal === "settings" && (
        <Dialog title={t("Settings")} close={() => show("")}>
          <label className="studio-language" htmlFor="studio-language">
            <span className="language-label">
              <Globe2 />
              {t("Language")}
              {language !== "en" && (
                <>
                  {" / "}
                  <bdi lang="en">Language</bdi>
                </>
              )}
            </span>
            <select
              id="studio-language"
              value={language}
              onChange={changeLanguage}
            >
              {Object.entries(window.StudioI18n.languages).map(
                ([code, name]) => (
                  <option key={code} value={code} lang={code} dir="auto">
                    {name}
                  </option>
                ),
              )}
            </select>
          </label>
          <h3>{t("Appearance")}</h3>
          <div className="choices">
            {choices.map(([id, n, G]) => (
              <button
                aria-pressed={theme === id}
                className={theme === id ? "selected" : ""}
                key={id}
                onClick={() => setTheme(id)}
              >
                <span aria-hidden="true" className={"swatch " + id}>
                  <i />
                  <i />
                  <i />
                </span>
                <span className="swatch-label">
                  <G />
                  {t(n)}
                </span>
              </button>
            ))}
          </div>
          <h3>{t("Local connection")}</h3>
          <div className="connection">
            <p className="status" role="status">
              <span className={connected ? "online" : ""} />
              {t(
                connected ? "Connected to Codex CLI" : "Codex CLI unavailable",
              )}
            </p>
            <p dir="ltr" className="project-path">
              {cwd}
            </p>
          </div>
          <footer className="version-footer">
            <small>
              <bdi>Codex Studio</bdi> · {t("Version")}{" "}
              <bdi id="studio-version" dir="ltr">
                {version}
              </bdi>
              <span>{t("Independent client")}</span>
            </small>
            <button onClick={() => open(cwd)} disabled={busy}>
              <RefreshCw /> {t("Reconnect")}
            </button>
          </footer>
        </Dialog>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
