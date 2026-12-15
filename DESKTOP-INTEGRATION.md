# PawnBook Desktop Integration Guide

This guide shows how to adapt your existing PawnBook web app to work with the desktop Electron wrapper's native APIs.

## 🔍 Detection

Your web app can detect if it's running in the desktop wrapper:

```javascript
// In your web app initialization
const isDesktop = window.isDesktop === true;
const platform = window.platform; // 'win32', 'darwin', 'linux'

if (isDesktop) {
  console.log('Running in PawnBook Desktop');
  // Enable desktop-specific features
}
```

## 💾 Backup & Restore (Desktop Native)

### Export Backup (Save .zip to Downloads/PawnBook)

```javascript
async function exportBackupDesktop(backupData) {
  // backupData: Uint8Array or Blob of the .zip file
  const base64 = await blobToBase64(backupData);
  const fileName = `PawnBook-Backup-${getDateString()}.zip`;

  const result = await window.pawnbookAPI.saveBackupFile(base64, fileName);

  if (result.canceled) {
    throw new Error('User canceled save');
  }
  if (!result.success) {
    throw new Error(result.error || 'Save failed');
  }

  return result.filePath; // Full path where saved
}

// Helper: Convert Blob/Uint8Array to base64
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob instanceof Uint8Array ? new Blob([blob]) : blob);
  });
}

function getDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
```

### Import Backup (Open .zip from file dialog)

```javascript
async function importBackupDesktop() {
  const file = await window.pawnbookAPI.selectBackupFile();

  if (file.canceled || !file.filePaths?.length) {
    return null; // User canceled
  }

  const result = await window.pawnbookAPI.readBackupFile(file.filePaths[0]);

  if (!result.success) {
    throw new Error(result.error || 'Read failed');
  }

  // result.data is base64 - convert to Uint8Array
  const binary = atob(result.data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes; // Pass to your existing restore logic
}
```

### Get Default Backup Folder

```javascript
const backupFolder = await window.pawnbookAPI.getBackupFolder();
// Returns: "C:\Users\<name>\Downloads\PawnBook"
```

## 🖨️ Native Printing

```javascript
async function printReceiptDesktop(htmlContent) {
  const result = await window.pawnbookAPI.printReceipt(htmlContent);

  if (!result.success) {
    throw new Error(result.error || 'Print failed');
  }
  // Print dialog was shown, user handled it
}
```

## 📱 Unified API (Works Both Mobile & Desktop)

Create a wrapper that works on both platforms:

```javascript
// pawnbook-native.js - Include in your web app

const NativeAPI = {
  isDesktop: () => window.isDesktop === true,

  // Backup
  async exportBackup(zipBlob, fileName) {
    if (this.isDesktop()) {
      const base64 = await blobToBase64(zipBlob);
      return window.pawnbookAPI.saveBackupFile(base64, fileName);
    } else {
      // Mobile: use Web Share API or <a download>
      return shareViaWeb(zipBlob, fileName);
    }
  },

  async importBackup() {
    if (this.isDesktop()) {
      const file = await window.pawnbookAPI.selectBackupFile();
      if (file.canceled) return null;
      const result = await window.pawnbookAPI.readBackupFile(file.filePaths[0]);
      return base64ToBytes(result.data);
    } else {
      // Mobile: use <input type="file">
      return pickFileMobile();
    }
  },

  // Print
  async print(htmlContent) {
    if (this.isDesktop()) {
      return window.pawnbookAPI.printReceipt(htmlContent);
    } else {
      // Mobile: window.print() or PDF generation
      window.print();
    }
  },

  // App Info
  async getInfo() {
    if (this.isDesktop()) {
      return window.pawnbookAPI.getAppInfo();
    }
    return { platform: 'web', isPackaged: false };
  }
};

// Helpers
function blobToBase64(blob) { /* ... */ }
function base64ToBytes(base64) { /* ... */ }
function shareViaWeb(blob, name) { /* ... */ }
function pickFileMobile() { /* ... */ }

// Export for use in your app
window.PawnBookNative = NativeAPI;
```

## 🎯 Integration Checklist

Update these in your web app:

| Feature | Mobile (Current) | Desktop (New) | Status |
|---------|------------------|---------------|--------|
| Export Backup | Share Sheet → Save | Native Save Dialog | ☐ |
| Import Backup | File Input | Native Open Dialog | ☐ |
| Print Receipt | window.print() | Native Print Dialog | ☐ |
| Backup Folder | N/A | `getBackupFolder()` | ☐ |
| App Version | package.json | `getAppInfo()` | ☐ |

## 🎨 UI Adjustments for Desktop

### Window Size Awareness
```css
/* Desktop has minimum 1100x750, but can be resized */
@media (min-width: 1200px) {
  .sidebar { width: 320px; }
  .main-content { padding: 32px; }
}

/* Detect desktop for hover states */
@media (hover: hover) and (pointer: fine) {
  .btn:hover { transform: translateY(-2px); }
  .table-row:hover { background: var(--hover-bg); }
}
```

### Hide Mobile-Only UI
```javascript
if (window.isDesktop) {
  document.body.classList.add('is-desktop');
  // Hide: "Add to Home Screen", "Share" buttons, mobile nav
}
```

```css
.is-desktop .mobile-only { display: none !important; }
.is-desktop .desktop-only { display: block !important; }
```

### Keyboard Shortcuts
```javascript
if (window.isDesktop) {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
      switch(e.key) {
        case 'n': e.preventDefault(); openNewPledge(); break;
        case 'l': e.preventDefault(); openLedger(); break;
        case 'e': e.preventDefault(); exportBackup(); break;
        case 'i': e.preventDefault(); importBackup(); break;
        case 'p': e.preventDefault(); printCurrentReceipt(); break;
      }
    }
  });
}
```

## 🔄 Menu Integration

Listen for menu actions from the desktop app:

```javascript
if (window.isDesktop) {
  window.pawnbookAPI.onMenuAction((action) => {
    switch(action) {
      case 'new-pledge': openNewPledge(); break;
      case 'open-ledger': openLedger(); break;
      case 'export-backup': exportBackup(); break;
      case 'import-backup': importBackup(); break;
      case 'print-receipt': printCurrentReceipt(); break;
      case 'show-shortcuts': showShortcutsModal(); break;
    }
  });
}
```

## 🧪 Testing

### Development Mode
```bash
npm run dev
```
- Opens with DevTools (Ctrl+Shift+I)
- Console shows `window.isDesktop = true`
- Test all native APIs

### Quick Test Script (paste in DevTools Console)
```javascript
// Test all desktop APIs
async function testDesktopAPIs() {
  if (!window.isDesktop) return console.log('Not in desktop');

  const info = await window.pawnbookAPI.getAppInfo();
  console.log('App Info:', info);

  const folder = await window.pawnbookAPI.getBackupFolder();
  console.log('Backup Folder:', folder);

  // Test print (opens dialog)
  // await window.pawnbookAPI.printReceipt('<h1>Test Receipt</h1>');

  console.log('All APIs accessible ✓');
}
testDesktopAPIs();
```

## 📦 Build & Distribute

1. **Copy your web app to `www/`** (replace placeholder)
2. **Run build**: `npm run dist` or double-click `build-windows.bat`
3. **Test**: Run `dist/PawnBook-Portable-*.exe`
4. **Distribute**: Share `PawnBook-Setup-*.exe` or portable version

## ⚠️ Important Notes

- **Relative paths only**: Use `./style.css` not `/style.css`
- **No localhost**: App loads via `file://` protocol
- **CSP**: Default allows inline scripts/styles for compatibility
- **Data persistence**: Uses `localStorage`/`IndexedDB` in app's userData folder
- **Updates**: Auto-updater ready (configure GitHub releases later)

## 🆘 Support

For issues with desktop integration:
1. Check DevTools Console in `npm run dev`
2. Verify `window.pawnbookAPI` exists
3. Test each API individually
4. Check `src/main.js` IPC handlers for errors

---

**PawnBook Desktop** • Built with Electron • © 2026 Ashok Accounting