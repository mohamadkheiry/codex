import { t } from "./strings";
const key = document.querySelector("meta[name=local-session]").content;
export async function api(action, params = {}, listener) {
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Studio-Session": key },
    body: JSON.stringify(params),
  });
  if (!response.ok)
    throw Error((await response.json()).error || "Request failed");
  if (!listener) return response.json();
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    done = false;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    const lines = (buffer + part.value).split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line) continue;
      const chunk = JSON.parse(line);
      if (chunk.type === "done") done = true;
      listener(chunk);
    }
  }
  if (!done)
    throw Error(
      "The connection closed before Codex finished. Reopen this chat to check the result.",
    );
}
export const label = (p) => p?.split(/[\\/]/).filter(Boolean).at(-1) || p;
export const get = (name, defaultValue) => {
  if (window.studioDesktop)
    return window.studioDesktop.initial[name] ?? defaultValue;
  try {
    return JSON.parse(localStorage.getItem("studio." + name)) ?? defaultValue;
  } catch {
    return defaultValue;
  }
};
export const save = (name, data) => {
  if (window.studioDesktop) return window.studioDesktop.save(name, data);
  try {
    localStorage.setItem("studio." + name, JSON.stringify(data));
  } catch {}
};
export function timeAgo(stamp, language = "en") {
  const minutes = Math.floor((Date.now() / 1000 - stamp) / 60);
  if (minutes < 1) return t("now");
  if (minutes < 60) return minutes.toLocaleString(language) + t("m");
  if (minutes < 1440)
    return Math.floor(minutes / 60).toLocaleString(language) + t("h");
  if (minutes < 10080)
    return Math.floor(minutes / 1440).toLocaleString(language) + t("d");
  return new Date(stamp * 1000).toLocaleDateString(language, {
    month: "short",
    day: "numeric",
  });
}
export function upsert(items, update) {
  const idx = items.findIndex((i) => i.id === update.id);
  const next = items.slice();
  if (idx < 0) next.push(update);
  else next[idx] = update;
  return next;
}
