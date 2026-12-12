const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('patateAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),

  // App & Updates
  getAppVersion: () => ipcRenderer.invoke('app:version'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },

  // Launcher Data (Servers & News) & Admin GitHub Sync
  getLauncherData: () => ipcRenderer.invoke('data:get'),
  getAdminStatus: () => ipcRenderer.invoke('admin:status'),
  verifyAndSaveAdmin: (payload) => ipcRenderer.invoke('admin:save', payload),
  logoutAdmin: () => ipcRenderer.invoke('admin:logout'),
  publishLauncherData: (data) => ipcRenderer.invoke('admin:publish', data),

  // Accounts (Microsoft + Crack)
  getAccounts: () => ipcRenderer.invoke('accounts:get'),
  loginMicrosoft: () => ipcRenderer.invoke('accounts:login-ms'),
  addCrackAccount: (username) => ipcRenderer.invoke('accounts:add-crack', username),
  setActiveAccount: (id) => ipcRenderer.invoke('accounts:set-active', id),
  removeAccount: (id) => ipcRenderer.invoke('accounts:remove', id),

  // Server Ping
  pingServer: (ip, port) => ipcRenderer.invoke('server:ping', { ip, port }),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),

  // Minecraft Launch
  launchServer: (server) => ipcRenderer.invoke('mc:launch', server),
  onLaunchStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('mc:status', handler);
    return () => ipcRenderer.removeListener('mc:status', handler);
  }
});

