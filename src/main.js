const { app, BrowserWindow, ipcMain, dialog, shell, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

// Keep a global reference of the window object
let mainWindow;
let splashWindow;

// App configuration
const APP_CONFIG = {
  name: 'PawnBook',
  version: '1.0.0',
  author: 'Ashok Accounting',
  minWidth: 1100,
  minHeight: 750,
  defaultWidth: 1300,
  defaultHeight: 850
};

// Paths
const isDev = !app.isPackaged;
const wwwPath = isDev
  ? path.join(__dirname, '..', 'www')
  : path.join(process.resourcesPath, 'www');
const indexPath = path.join(wwwPath, 'index.html');

// Create splash screen
function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    movable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false
  });

  // Splash screen HTML
  const splashHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: white;
          overflow: hidden;
        }
        .logo {
          width: 100px;
          height: 100px;
          border-radius: 20px;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 40px rgba(16, 185, 129, 0.5), 0 0 80px rgba(16, 185, 129, 0.2);
          animation: pulse 2s ease-in-out infinite;
          position: relative;
        }
        .logo::before {
          content: '';
          position: absolute;
          width: 40px;
          height: 40px;
          border: 3px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        .logo::after {
          content: '₹';
          font-size: 48px;
          font-weight: 800;
          color: white;
          text-shadow: 0 2px 10px rgba(0,0,0,0.3);
          z-index: 1;
        }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        h1 { margin-top: 24px; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
        .subtitle { margin-top: 8px; font-size: 14px; opacity: 0.7; color: #a5b4fc; }
        .loading { margin-top: 24px; width: 160px; height: 3px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; }
        .loading-bar { width: 0%; height: 100%; background: linear-gradient(90deg, #10b981, #34d399); animation: load 2s ease-in-out infinite; }
        @keyframes load { 0% { width: 0%; margin-left: 0; } 50% { width: 60%; margin-left: 0; } 100% { width: 0%; margin-left: 100%; } }
        .version { margin-top: 16px; font-size: 12px; opacity: 0.5; }
      </style>
    </head>
    <body>
      <div class="logo"></div>
      <h1>PawnBook</h1>
      <div class="subtitle">Pawn Shop Management</div>
      <div class="loading"><div class="loading-bar"></div></div>
      <div class="version">Version ${APP_CONFIG.version} • ${APP_CONFIG.author}</div>
    </body>
    </html>
  `;

  splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml)}`);
  splashWindow.once('ready-to-show', () => {
    splashWindow.show();
  });
}

// Create main application window
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: APP_CONFIG.defaultWidth,
    height: APP_CONFIG.defaultHeight,
    minWidth: APP_CONFIG.minWidth,
    minHeight: APP_CONFIG.minHeight,
    title: APP_CONFIG.name,
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    show: false,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    titleBarStyle: 'default',
    frame: true,
    resizable: true,
    fullscreenable: true
  });

  // Load the app
  mainWindow.loadFile(indexPath).catch(err => {
    console.error('Failed to load index.html:', err);
    // Show error dialog if file not found
    dialog.showErrorBox(
      'PawnBook - Missing Files',
      'Could not find the application files (www/index.html).\n\n' +
      'Please ensure the "www" folder with index.html is present.\n' +
      'If you just installed, try reinstalling the app.'
    );
    app.quit();
  });

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    if (splashWindow) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow.show();
    mainWindow.focus();
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Prevent navigation to external URLs
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'file:') {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  // Create application menu
  createMenu();

  return mainWindow;
}

// Create application menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Pledge',
          accelerator: 'Ctrl+N',
          click: () => mainWindow?.webContents.send('menu-action', 'new-pledge')
        },
        {
          label: 'Open Ledger',
          accelerator: 'Ctrl+L',
          click: () => mainWindow?.webContents.send('menu-action', 'open-ledger')
        },
        { type: 'separator' },
        {
          label: 'Export Backup...',
          accelerator: 'Ctrl+E',
          click: () => mainWindow?.webContents.send('menu-action', 'export-backup')
        },
        {
          label: 'Import Backup...',
          accelerator: 'Ctrl+I',
          click: () => mainWindow?.webContents.send('menu-action', 'import-backup')
        },
        { type: 'separator' },
        {
          label: 'Print Receipt',
          accelerator: 'Ctrl+P',
          click: () => mainWindow?.webContents.send('menu-action', 'print-receipt')
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', label: 'Reload' },
        { role: 'forceReload', label: 'Force Reload' },
        { role: 'toggleDevTools', label: 'Developer Tools' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Actual Size' },
        { role: 'zoomIn', label: 'Zoom In' },
        { role: 'zoomOut', label: 'Zoom Out' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Fullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize', label: 'Minimize' },
        { role: 'close', label: 'Close' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About PawnBook',
          click: () => showAboutDialog()
        },
        {
          label: 'Keyboard Shortcuts',
          click: () => mainWindow?.webContents.send('menu-action', 'show-shortcuts')
        },
        { type: 'separator' },
        {
          label: 'Check for Updates',
          click: () => checkForUpdates(true)
        },
        {
          label: 'Report Issue',
          click: () => shell.openExternal('https://github.com/ashokaccounting/pawnbook/issues')
        }
      ]
    }
  ];

  // macOS adjustments
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.name,
      submenu: [
        { role: 'about', label: 'About PawnBook' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide', label: 'Hide PawnBook' },
        { role: 'hideOthers', label: 'Hide Others' },
        { role: 'unhide', label: 'Show All' },
        { type: 'separator' },
        { role: 'quit', label: 'Quit PawnBook' }
      ]
    });
  }

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Show about dialog
function showAboutDialog() {
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'About PawnBook',
    message: 'PawnBook',
    detail: `Version ${APP_CONFIG.version}\n\nPawn Shop Management System\n\n© 2026 Ashok Accounting. All rights reserved.\n\nDesigned and developed by Ashok Accounting.`,
    buttons: ['OK'],
    icon: nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.ico'))
  });
}

// Check for updates (optional - for future use)
function checkForUpdates(userInitiated = false) {
  if (isDev) {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Updates',
      message: 'Updates are disabled in development mode.',
      buttons: ['OK']
    });
    return;
  }

  autoUpdater.checkForUpdates().catch(err => {
    if (userInitiated) {
      dialog.showErrorBox('Update Error', `Failed to check for updates: ${err.message}`);
    }
  });
}

// IPC Handlers

// Select backup file for restore
ipcMain.handle('select-backup-file', async () => {
  if (!mainWindow) return { canceled: true };

  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select PawnBook Backup File',
    defaultPath: app.getPath('downloads'),
    filters: [
      { name: 'PawnBook Backup', extensions: ['zip'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile', 'showHiddenFiles']
  });

  return result;
});

// Read backup file
ipcMain.handle('read-backup-file', async (event, filePath) => {
  try {
    const data = fs.readFileSync(filePath);
    return { success: true, data: data.toString('base64') };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Save backup file
ipcMain.handle('save-backup-file', async (event, base64Data, suggestedName) => {
  if (!mainWindow) return { canceled: true };

  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save PawnBook Backup',
    defaultPath: path.join(app.getPath('downloads'), 'PawnBook', suggestedName),
    filters: [
      { name: 'PawnBook Backup', extensions: ['zip'] }
    ],
    properties: ['createDirectory', 'showOverwriteConfirmation']
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  try {
    const buffer = Buffer.from(base64Data, 'base64');
    fs.writeFileSync(result.filePath, buffer);
    return { success: true, filePath: result.filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Native print
ipcMain.handle('print-receipt', async (event, htmlContent) => {
  if (!mainWindow) return { success: false, error: 'No window' };

  // Create a hidden window for printing
  const printWindow = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  try {
    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);

    await new Promise((resolve, reject) => {
      printWindow.webContents.on('did-finish-load', () => {
        printWindow.webContents.print({
          silent: false,
          printBackground: true,
          deviceName: '',
          color: true,
          margins: { marginType: 'default' },
          landscape: false,
          pagesPerSheet: 1,
          collate: false,
          scaleFactor: 100
        }, (success, errorType) => {
          if (success) resolve();
          else reject(new Error(errorType));
        });
      });
      printWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        reject(new Error(errorDescription));
      });
    });

    printWindow.close();
    return { success: true };
  } catch (error) {
    printWindow.close();
    return { success: false, error: error.message };
  }
});

// Get app info
ipcMain.handle('get-app-info', () => {
  return {
    name: APP_CONFIG.name,
    version: APP_CONFIG.version,
    author: APP_CONFIG.author,
    platform: process.platform,
    isPackaged: app.isPackaged,
    paths: {
      downloads: app.getPath('downloads'),
      documents: app.getPath('documents'),
      userData: app.getPath('userData'),
      temp: app.getPath('temp')
    }
  };
});

// Get PawnBook backup folder
ipcMain.handle('get-backup-folder', () => {
  const backupDir = path.join(app.getPath('downloads'), 'PawnBook');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  return backupDir;
});

// App lifecycle

app.whenReady().then(() => {
  createSplashWindow();

  // Small delay for splash screen
  setTimeout(() => {
    createMainWindow();
  }, 1500);

  // Auto-updater events (for future)
  autoUpdater.on('update-available', () => {
    mainWindow?.webContents.send('update-available');
  });
  autoUpdater.on('update-downloaded', () => {
    mainWindow?.webContents.send('update-downloaded');
  });
  autoUpdater.on('error', (err) => {
    console.error('Auto-updater error:', err);
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});

// Security: prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
});

// Handle certificate errors
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  if (isDev) {
    event.preventDefault();
    callback(true);
  } else {
    callback(false);
  }
});

// Disable hardware acceleration if needed (uncomment if issues)
// app.disableHardwareAcceleration();

console.log(`PawnBook ${APP_CONFIG.version} starting...`);
console.log(`Platform: ${process.platform}`);
console.log(`Packaged: ${app.isPackaged}`);
console.log(`WWW Path: ${wwwPath}`);