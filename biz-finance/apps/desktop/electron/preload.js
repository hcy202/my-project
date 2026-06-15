import { contextBridge, ipcRenderer } from 'electron';
// 暴露 API 到渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
    // 应用信息
    getAppVersion: () => ipcRenderer.invoke('get-app-version'),
    getAppName: () => ipcRenderer.invoke('get-app-name'),
    // 窗口控制
    minimizeWindow: () => ipcRenderer.send('minimize-window'),
    maximizeWindow: () => ipcRenderer.send('maximize-window'),
    closeWindow: () => ipcRenderer.send('close-window'),
    // 文件操作
    showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
    showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
    // 事件监听
    onMessage: (callback) => {
        ipcRenderer.on('message', (_event, message) => callback(message));
    },
});
//# sourceMappingURL=preload.js.map