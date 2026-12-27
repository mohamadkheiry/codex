import React, { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  Copy,
  FilePenLine,
  Terminal,
  X,
  GitBranch,
  RefreshCw,
  FileDiff,
  ShieldCheck,
  PanelRightClose,
  ChevronRight,
  FolderOpen,
} from "lucide-react";
import { api } from "./data";
import { t } from "./strings";
export function Mark() {
  return <span aria-hidden="true" className="studio-mark" />;
}
export function Icon({ title, children, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      title={title}
      aria-label={title}
      {...rest}
    >
      {children}
    </button>
  );
}
export function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="studio-dialog"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <header>
          <strong>{title}</strong>
          <Icon title={t("Close")} onClick={close}>
            <X />
          </Icon>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function CopyText({ text }) {
  const [state, set] = useState(false);
  return (
    <Icon
      title={t(state ? "Copied" : "Copy")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set(true);
          setTimeout(() => set(false), 1600);
        } catch {
          set(false);
        }
      }}
    >
      {state ? <Check /> : <Copy />}
    </Icon>
  );
}
const mdParts = {
  img: ({ alt }) => <em>{alt || t("Image")}</em>,
  a: ({ href, children }) =>
    /^https?:\/\//.test(href) ? (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  pre: ({ children }) => (
    <div className="pre">
      <div className="snippet-bar">
        <Terminal />
        <bdi dir="ltr">
          {children.props?.className?.replace(/^language-/, "")}
        </bdi>
        <span className="grow" />
        <CopyText text={String(children.props?.children || "")} />
      </div>
      <pre dir="ltr">{children}</pre>
    </div>
  ),
  p: ({ children }) => <p dir="auto">{children}</p>,
  li: ({ children }) => <li dir="auto">{children}</li>,
  table: ({ children }) => (
    <div className="table">
      <table>{children}</table>
    </div>
  ),
};
export function Message({ item }) {
  const user = item.type === "userMessage";
  const tool = item.type === "commandExecution";
  if (tool || item.type === "fileChange") {
    return (
      <details className="activity" data-status={item.status}>
        <summary>
          {tool ? <Terminal /> : <FilePenLine />}
          <span>
            {tool ? (
              <bdi dir="ltr">{item.command}</bdi>
            ) : (
              <>
                {t("Changed")}{" "}
                <bdi dir="ltr">
                  {item.changes.map((x) => x.path).join(", ")}
                </bdi>
              </>
            )}
          </span>
          <small>{t(item.status)}</small>
          <ChevronRight />
        </summary>
        <pre dir="ltr">
          {tool
            ? [item.command, item.aggregatedOutput].join("\n")
            : item.changes.map((x) => x.diff).join("\n")}
        </pre>
      </details>
    );
  }
  const body = user
    ? item.content.map((i) => i.text || i.name || "[" + i.type + "]").join("\n")
    : item.text;
  if (!body) return null;
  return (
    <article className={user ? "user" : "agent"}>
      {!user && (
        <div className="byline">
          <Mark />
          <bdi>Codex</bdi>
        </div>
      )}
      <div dir="auto">
        {user ? (
          body
        ) : (
          <Markdown remarkPlugins={[remarkGfm]} components={mdParts}>
            {body}
          </Markdown>
        )}
      </div>
      <CopyText text={body} />
    </article>
  );
}
export function Changes({ project, close, revision }) {
  const [data, set] = useState(null);
  const [count, update] = useState(0);
  useEffect(() => {
    let stale = false;
    set(null);
    api("changes", { cwd: project.cwd })
      .then((data) => {
        if (!stale) set(data);
      })
      .catch((e) => {
        if (!stale) set({ error: e.message });
      });
    return () => {
      stale = true;
    };
  }, [project.cwd, count, revision]);
  return (
    <aside className="review">
      <header>
        <FileDiff />
        <strong>{t("Changes")}</strong>
        <span className="grow" />
        <Icon title={t("Refresh changes")} onClick={() => update((c) => c + 1)}>
          <RefreshCw />
        </Icon>
        <Icon title={t("Close changes")} onClick={close}>
          <PanelRightClose />
        </Icon>
      </header>
      {!project.branch ? (
        <div className="empty">
          <FolderOpen />
          {t("Open a Git repository to review changes.")}
        </div>
      ) : !data ? (
        <p>{t("Loading changes…")}</p>
      ) : data.error ? (
        <p dir="auto">{t(data.error)}</p>
      ) : !data.status ? (
        <div className="empty">
          <Check />
          <div>
            {t("No changes in")} <bdi dir="ltr">{project.branch}</bdi>
          </div>
        </div>
      ) : (
        <>
          <div className="reviewbody">
            <div className="branch">
              <GitBranch />
              <bdi dir="ltr">{project.branch}</bdi>
            </div>
            <pre dir="ltr">{data.status}</pre>
            {data.patch ? (
              <pre className="diff" dir="ltr">
                {data.patch.split("\n").map((l, i) => (
                  <div
                    key={i}
                    className={
                      /^(diff --git |index |--- |[+]{3} )/.test(l)
                        ? "diff-file"
                        : l.startsWith("+")
                          ? "add"
                          : l.startsWith("-")
                            ? "remove"
                            : l.startsWith("@@")
                              ? "line"
                              : ""
                    }
                  >
                    {l || " "}
                  </div>
                ))}
              </pre>
            ) : (
              <p>{t("New files have no tracked diff yet.")}</p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
export function Approval({ request, answer }) {
  return (
    <section className="approval">
      <strong>
        <ShieldCheck />
        {t(request.command ? "Allow this command?" : "Allow these changes?")}
      </strong>
      {request.reason && <p dir="auto">{request.reason}</p>}
      <pre dir="ltr">
        {[request.cwd, request.command, request.grantRoot]
          .filter(Boolean)
          .join("\n")}
      </pre>
      <footer>
        <button onClick={() => answer(false)}>{t("Decline")}</button>
        <button className="solid" onClick={() => answer(true)}>
          {t("Allow once")}
        </button>
      </footer>
    </section>
  );
}
