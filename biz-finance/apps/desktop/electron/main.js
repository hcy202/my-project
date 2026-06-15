import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
let mainWindow = null;
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 800,
        title: '小微企业财务管理系统',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        // Windows 特定设置
        ...(process.platform === 'win32' && {
            titleBarStyle: 'default',
            frame: true,
        }),
    });
    // 开发环境加载本地服务器
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    }
    else {
        // 生产环境加载打包后的文件
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
// IPC 通信示例
ipcMain.handle('get-app-version', () => {
    return app.getVersion();
});
ipcMain.handle('get-app-name', () => {
    return app.getName();
});
//# sourceMappingURL=main.js.map