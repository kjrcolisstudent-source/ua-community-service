// Electron wrapper: starts the Express server inside Electron and shows it in a window.
// Place this file in the project root (ua-volunteer-system/) next to package.json.
import { app, BrowserWindow, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5000;

// Keep the SQLite DB in a writable per-user folder (the installed app folder is read-only).
process.env.UA_DATA_DIR = app.getPath('userData');
process.env.PORT = String(PORT);

function waitForServer(cb, tries = 60) {
  http.get(`http://localhost:${PORT}`, () => cb()).on('error', () => {
    if (tries <= 0) return dialog.showErrorBox('UA Volunteer System', 'Server failed to start.');
    setTimeout(() => waitForServer(cb, tries - 1), 500);
  });
}

async function start() {
  try {
    await import(pathToFileURL(path.join(__dirname, 'backend', 'server.js')).href);
  } catch (e) {
    dialog.showErrorBox('UA Volunteer System', String(e && e.stack || e));
    return app.quit();
  }
  waitForServer(() => {
    const icoPath = path.join(__dirname, 'backend', 'assets', 'ua-logo.ico');
    const pngPath = path.join(__dirname, 'backend', 'assets', 'ua-logo.png');
    const iconPath = fs.existsSync(icoPath) ? icoPath : pngPath;

    const win = new BrowserWindow({
      width: 1366, height: 860, autoHideMenuBar: true,
      title: 'UA Volunteer System - University of the Assumption',
      icon: iconPath,
      webPreferences: { contextIsolation: true, nodeIntegration: false }
    });
    win.loadURL(`http://localhost:${PORT}`);
  });
}

app.name = 'UA Volunteer System';
app.whenReady().then(start);
app.on('window-all-closed', () => app.quit());
