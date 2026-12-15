# PawnBook Desktop - Windows Electron App

Professional desktop wrapper for the PawnBook pawn shop management system. Builds to a native Windows `.exe` (installer + portable) with offline backup/restore and native printing.

## 🎯 Features

- **Offline-First**: No internet required, runs completely locally
- **Native Backup/Restore**: Uses Windows file dialogs for `.zip` backup files (Downloads/PawnBook)
- **Native Printing**: Receipts print via system print dialog (Save as PDF supported)
- **Secure**: Context isolation, sandboxed renderer, no Node integration in web view
- **Professional Installer**: NSIS installer with shortcuts, uninstaller, license
- **Portable Version**: Single `.exe` that runs without installation
- **Auto-Updater Ready**: Framework in place for future updates
- **Custom Icon & Splash**: Branded startup experience

## 📁 Project Structure

```
pawnbook-desktop/
├── package.json           # Electron config & build settings
├── preload.js             # Secure IPC bridge (renderer ↔ main)
├── src/
│   ├── main.js           # Electron main process
│   └── create-icons.js   # Icon generator (run once)
├── build/
│   ├── icon.ico          # Windows app icon (generated)
│   └── license.txt       # Installer license
├── www/                   # ← PUT YOUR WEB APP HERE
│   └── index.html        # Your PawnBook web app entry point
└── dist/                 # Build output (created after build)
    ├── PawnBook-Setup-1.0.0-x64.exe
    └── PawnBook-Portable-1.0.0-x64.exe
```

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** (LTS recommended) - [Download](https://nodejs.org/)
- **Git** (optional, for cloning)
- **Windows 10/11** (for building Windows targets)

### 1. Extract & Install Dependencies

```bash
# Extract the project zip to a folder
# Open terminal in that folder

cd pawnbook-desktop
npm install
```

### 2. Add Your Web App

**Replace the entire `www/` folder contents** with your PawnBook web app:
- `index.html` (your main entry point)
- All CSS, JS, images, fonts
- Any subfolders

> The web app loads via `file://` protocol. Ensure all paths are relative (no leading `/`).

### 3. Generate Icons (First Time Only)

```bash
npm run create-icons
```
This creates `build/icon.ico` and PNG sizes from the SVG logo.

### 4. Development Mode

```bash
npm run dev
```
Opens the app with DevTools. Hot reload not supported (restart to see changes).

### 5. Build for Windows

```bash
# Build both installer and portable
npm run dist

# Or build only installer
npm run build
```

**Output in `dist/`:**
- `PawnBook-Setup-1.0.0-x64.exe` - Full installer (NSIS)
- `PawnBook-Portable-1.0.0-x64.exe` - Portable single executable

## 📦 Backup & Restore (Desktop)

The desktop app provides **native file dialogs** - no browser share menu:

| Action | Web App (Mobile) | Desktop App |
|--------|------------------|-------------|
| **Export Backup** | Share sheet → Save to Files | Native "Save As" dialog → Downloads/PawnBook |
| **Import Backup** | File picker → Share | Native "Open File" dialog → Select .zip |

**Backup Location:** `Downloads/PawnBook/PawnBook-Backup-YYYY-MM-DD.zip`

The web app detects desktop mode via `window.isDesktop` and uses `pawnbookAPI`:
```javascript
// Export backup (desktop)
const result = await window.pawnbookAPI.saveBackupFile(base64Zip, 'PawnBook-Backup-2026-01-15.zip');

// Import backup (desktop)
const file = await window.pawnbookAPI.selectBackupFile();
if (!file.canceled) {
  const data = await window.pawnbookAPI.readBackupFile(file.filePaths[0]);
  // data.data is base64 - decode and restore
}
```

## 🖨️ Native Printing

```javascript
// Print receipt (desktop) - opens system print dialog
await window.pawnbookAPI.printReceipt(receiptHtmlContent);
```

## 🔧 Configuration

### Window Size
Edit `src/main.js` → `APP_CONFIG`:
```javascript
const APP_CONFIG = {
  minWidth: 1100,
  minHeight: 750,
  defaultWidth: 1300,
  defaultHeight: 850
};
```

### App Metadata
Edit `package.json`:
```json
{
  "name": "pawnbook",
  "version": "1.0.0",
  "build": {
    "appId": "com.yourcompany.pawnbook",
    "productName": "PawnBook",
    "copyright": "© 2026 Your Company"
  }
}
```

### Custom Icon
1. Replace `src/icon.svg` with your design
2. Run `npm run create-icons`
3. Rebuild

## 🛡️ Security Model

| Feature | Setting |
|---------|---------|
| Context Isolation | ✅ Enabled |
| Node Integration | ❌ Disabled |
| Sandbox | ✅ Enabled |
| Web Security | ✅ Enabled |
| Preload Script | ✅ Required |
| IPC | ✅ contextBridge only |

No access to Node.js from the web app. All native operations go through `pawnbookAPI`.

## 📋 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | New Pledge |
| `Ctrl+L` | Open Ledger |
| `Ctrl+E` | Export Backup |
| `Ctrl+I` | Import Backup |
| `Ctrl+P` | Print Receipt |
| `F11` | Toggle Fullscreen |
| `Ctrl+R` | Reload |
| `Ctrl+Shift+I` | DevTools |

## 🏗️ Build Details

### NSIS Installer (`PawnBook-Setup-*.exe`)
- Installs to Program Files
- Creates Start Menu & Desktop shortcuts
- Adds uninstaller
- Shows license agreement
- Per-machine or per-user install

### Portable (`PawnBook-Portable-*.exe`)
- Single executable
- Runs from any folder (USB, network)
- Stores data in `AppData/Roaming/PawnBook`
- No admin rights needed

## 🔄 Updating the App

### For Users (Future)
Auto-updater framework is included. When you publish updates to GitHub Releases:
```javascript
// In main.js - autoUpdater checks on startup
autoUpdater.checkForUpdates();
```

### For Developers
1. Update version in `package.json`
2. Rebuild: `npm run dist`
3. Distribute new `.exe` files

## 🐛 Troubleshooting

### "Could not find application files"
- Ensure `www/index.html` exists
- Check `www/` was copied to build (see `extraResources` in package.json)
- In development, verify path in `main.js`: `wwwPath`

### White Screen / App Won't Load
- Open DevTools (`Ctrl+Shift+I`) in dev mode
- Check Console for errors
- Verify all asset paths are relative (e.g., `./style.css` not `/style.css`)

### Backup Save Fails
- App tries: Direct save → "Save As" dialog → Share fallback
- Check `Settings > Backup > Last Attempt` in app for details
- Ensure Downloads folder is accessible

### Icon Not Showing
- Run `npm run create-icons` before build
- Verify `build/icon.ico` exists
- Rebuild after icon changes

### Antivirus Flags Build
- Electron apps sometimes trigger false positives
- Sign the executable with a code signing certificate (recommended for distribution)
- Or add exception in Windows Defender

## 📝 License

Proprietary - © 2026 Ashok Accounting. All rights reserved.

## 👨‍💻 Developer

**Ashok Accounting** - Designed and developed by Ashok Accounting.

---

### Next Steps for You

1. **Extract** this project to your computer
2. **Run** `npm install` in the folder
3. **Copy** your PawnBook web app into `www/`
4. **Run** `npm run create-icons`
5. **Build** with `npm run dist`
6. **Test** the `.exe` files in `dist/`
7. **Distribute** `PawnBook-Setup-1.0.0-x64.exe` to users

The desktop app will run your exact same web code, but with native file/print dialogs and no browser chrome.