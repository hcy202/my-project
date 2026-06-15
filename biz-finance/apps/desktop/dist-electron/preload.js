"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  // 应用信息
  getAppVersion: () => electron.ipcRenderer.invoke("get-app-version"),
  getAppName: () => electron.ipcRenderer.invoke("get-app-name"),
  // 窗口控制
  minimizeWindow: () => electron.ipcRenderer.send("minimize-window"),
  maximizeWindow: () => electron.ipcRenderer.send("maximize-window"),
  closeWindow: () => electron.ipcRenderer.send("close-window"),
  // 文件操作
  showSaveDialog: (options) => electron.ipcRenderer.invoke("show-save-dialog", options),
  showOpenDialog: (options) => electron.ipcRenderer.invoke("show-open-dialog", options),
  // 事件监听
  onMessage: (callback) => {
    electron.ipcRenderer.on("message", (_event, message) => callback(message));
  }
});
