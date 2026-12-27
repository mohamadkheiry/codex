const { ipcRenderer, contextBridge } = require("electron");
contextBridge.exposeInMainWorld("studioDesktop", {
  platform: process.platform,
  pair: (request) => ipcRenderer.invoke("studio:pair", request),
  initial: ipcRenderer.sendSync("studio:read"),
  save: (key, value) => ipcRenderer.send("studio:save", key, value),
});
