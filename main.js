const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// ── Data file path (next to the app, in userData) ──────────────────────────
const userDataPath = app.getPath('userData');
const DATA_FILE = path.join(userDataPath, 'entries.json');

// ── Ensure data file exists ────────────────────────────────────────────────
function ensureDataFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ entries: {} }, null, 2), 'utf-8');
  }
}

// ── Read all entries ───────────────────────────────────────────────────────
function readEntries() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return { entries: {} };
  }
}

// ── Write entry for a given date ───────────────────────────────────────────
function writeEntry(date, entry) {
  const data = readEntries();
  data.entries[date] = { ...entry, savedAt: new Date().toISOString() };
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  return true;
}

// ── Delete entry for a given date ─────────────────────────────────────────
function deleteEntry(date) {
  const data = readEntries();
  delete data.entries[date];
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  return true;
}

// ── IPC handlers ───────────────────────────────────────────────────────────
ipcMain.handle('entries:getAll', () => readEntries());
ipcMain.handle('entries:save', (_, { date, entry }) => writeEntry(date, entry));
ipcMain.handle('entries:delete', (_, { date }) => deleteEntry(date));
ipcMain.handle('app:getDataPath', () => DATA_FILE);

// ── Create Window ──────────────────────────────────────────────────────────
function createWindow() {
  const win = new BrowserWindow({
    width: 820,
    height: 900,
    minWidth: 600,
    minHeight: 700,
    title: 'Daily Feelings',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#F7F4EF',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Open devtools in dev mode
  if (process.argv.includes('--dev')) {
    win.webContents.openDevTools();
  }

  // Open external links in browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  ensureDataFile();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
