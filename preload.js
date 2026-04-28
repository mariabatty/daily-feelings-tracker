const { contextBridge, ipcRenderer } = require('electron');

// ── Expose a safe API to the renderer process ──────────────────────────────
contextBridge.exposeInMainWorld('dailyApp', {
  // Get all saved entries
  getAll: () => ipcRenderer.invoke('entries:getAll'),

  // Save an entry for a specific date
  save: (date, entry) => ipcRenderer.invoke('entries:save', { date, entry }),

  // Delete an entry for a specific date
  delete: (date) => ipcRenderer.invoke('entries:delete', { date }),

  // Get the path to the data file (for info display)
  getDataPath: () => ipcRenderer.invoke('app:getDataPath'),

  // Platform info
  platform: process.platform
});
