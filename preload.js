const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('pawnbookAPI', {
  // Backup & Restore
  selectBackupFile: () => ipcRenderer.invoke('select-backup-file'),
  readBackupFile: (filePath) => ipcRenderer.invoke('read-backup-file', filePath),
  saveBackupFile: (base64Data, suggestedName) => ipcRenderer.invoke('save-backup-file', base64Data, suggestedName),
  getBackupFolder: () => ipcRenderer.invoke('get-backup-folder'),

  // Printing
  printReceipt: (htmlContent) => ipcRenderer.invoke('print-receipt', htmlContent),

  // App Info
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  // Menu actions (sent from main to renderer)
  onMenuAction: (callback) => {
    ipcRenderer.on('menu-action', (event, action) => callback(action));
    return () => ipcRenderer.removeAllListeners('menu-action');
  },

  // Update events
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', callback);
    return () => ipcRenderer.removeAllListeners('update-available');
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', callback);
    return () => ipcRenderer.removeAllListeners('update-downloaded');
  },

  // Utility: show native dialogs
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),
  showErrorBox: (title, content) => ipcRenderer.invoke('show-error-box', title, content),

  // File system helpers
  writeFile: (filePath, data) => ipcRenderer.invoke('write-file', filePath, data),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
});

// Also expose a minimal Node-like API for the web app to detect desktop mode
contextBridge.exposeInMainWorld('isDesktop', true);
contextBridge.exposeInMainWorld('platform', process.platform);