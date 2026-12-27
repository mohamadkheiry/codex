const {
  app,
  BrowserWindow,
  dialog,
  session,
  nativeTheme,
  ipcMain,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
let server, win, pairing;
app.setName("Codex Studio");
const file = () =>
  path.join(app.getPath("userData"), "studio-preferences.json");
let prefs = {};
const allowed = [
  "language",
  "theme",
  "pinned",
  "model",
  "effort",
  "tier",
  "projects",
];
const nativeLabels = {
  en: ["Open a local project", "Cannot start Codex Studio"],
  fa: ["باز کردن پروژهٔ محلی", "اجرای Codex Studio ممکن نیست"],
  ar: ["فتح مشروع محلي", "تعذّر تشغيل Codex Studio"],
  tr: ["Yerel proje aç", "Codex Studio başlatılamıyor"],
  de: ["Lokales Projekt öffnen", "Codex Studio kann nicht gestartet werden"],
  fr: ["Ouvrir un projet local", "Impossible de démarrer Codex Studio"],
};
const labels = () =>
  Object.hasOwn(nativeLabels, prefs.language)
    ? nativeLabels[prefs.language]
    : nativeLabels.en;
function makeWindow() {
  const mac = process.platform === "darwin";
  win = new BrowserWindow({
    title: "Codex Studio",
    width: 1310,
    height: 855,
    minWidth: 760,
    minHeight: 520,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#101318" : "#ffffff",
    icon: path.join(__dirname, "dist", "studio.png"),
    titleBarStyle: "hidden",
    trafficLightPosition: mac ? { x: 16, y: 17 } : undefined,
    titleBarOverlay: mac
      ? undefined
      : {
          height: 50,
          color: "#00000000",
          symbolColor: nativeTheme.shouldUseDarkColors ? "#dddddd" : "#333333",
        },
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  win.setMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("did-start-navigation", (_e, _url, _inPlace, main) => {
    if (main) pairing?.close();
  });
  win.webContents.on("render-process-gone", () => pairing?.close());
  win.webContents.on("will-navigate", (e, url) => {
    if (url !== server.origin + "/") e.preventDefault();
  });
  win.on("closed", () => {
    pairing?.close();
    win = null;
  });
  win.loadURL(server.origin);
}
app
  .whenReady()
  .then(async () => {
    try {
      prefs = JSON.parse(fs.readFileSync(file(), "utf8"));
    } catch {}
    if (["light", "dark", "system"].includes(prefs.theme))
      nativeTheme.themeSource = prefs.theme;
    const trusted = (wc) =>
      !!win && wc === win.webContents && wc.getURL() === server.origin + "/";
    session.defaultSession.setPermissionRequestHandler(
      (wc, permission, done, details) => {
        done(
          trusted(wc) &&
            permission === "media" &&
            details.isMainFrame !== false &&
            details.mediaTypes?.length === 1 &&
            details.mediaTypes[0] === "video",
        );
      },
    );
    session.defaultSession.setPermissionCheckHandler(
      (wc, permission, origin, details) =>
        trusted(wc) &&
        origin === server.origin &&
        permission === "media" &&
        details.mediaType === "video",
    );
    const { PairLink } = app.isPackaged
      ? require("./pair-bundle.cjs")
      : await import(pathToFileURL(path.join(__dirname, "pair.mjs")).href);
    pairing = new PairLink();
    ipcMain.handle("studio:pair", async (e, body) => {
      if (!trusted(e.sender) || e.senderFrame !== win.webContents.mainFrame)
        throw Error("Pairing requires the Studio window.");
      return pairing.action(body);
    });
    const { serve } = await import(
      pathToFileURL(path.join(__dirname, "server.mjs")).href
    );
    const fallback = path.join(app.getPath("documents"), "Codex Studio");
    const root =
      process.env.STUDIO_ROOT ||
      prefs.projects?.find((p) => fs.existsSync(p)) ||
      fallback;
    if (root === fallback) fs.mkdirSync(root, { recursive: true });
    server = await serve({
      root,
      pickFolder: async () => {
        const r = await dialog.showOpenDialog(win, {
          properties: ["openDirectory"],
          title: labels()[0],
        });
        return r.canceled ? null : r.filePaths[0];
      },
    });
    ipcMain.on("studio:read", (e) => {
      e.returnValue = e.sender === win?.webContents ? prefs : {};
    });
    ipcMain.on("studio:save", (e, key, value) => {
      if (e.sender !== win?.webContents || !allowed.includes(key)) return;
      if (
        key === "language" &&
        (typeof value !== "string" || !Object.hasOwn(nativeLabels, value))
      )
        return;
      if (key === "theme" && ["light", "dark", "system"].includes(value)) {
        nativeTheme.themeSource = value;
        if (process.platform !== "darwin")
          win.setTitleBarOverlay({
            symbolColor: nativeTheme.shouldUseDarkColors ? "#ddd" : "#333",
          });
      }
      if (JSON.stringify(prefs[key]) === JSON.stringify(value)) return;
      prefs[key] = value;
      try {
        fs.writeFileSync(file(), JSON.stringify(prefs), { mode: 0o600 });
      } catch {}
    });
    makeWindow();
    app.on("activate", () => {
      if (!win) makeWindow();
    });
  })
  .catch((e) => {
    dialog.showErrorBox(labels()[1], e.message);
    app.quit();
  });
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("before-quit", () => {
  pairing?.close();
  server?.close();
});
