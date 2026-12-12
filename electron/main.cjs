const path = require('path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const util = require('minecraft-server-util');
const store = require('./store.cjs');
const githubSync = require('./github-sync.cjs');
const mcLauncher = require('./mc-launcher.cjs');

let mainWindow = null;
const isDev = !app.isPackaged;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', payload);
  }
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ status: 'checking', message: 'Vérification des mises à jour...' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      status: 'available',
      version: info.version,
      message: `Mise à jour v${info.version} disponible !`
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateStatus({
      status: 'up-to-date',
      version: info.version,
      message: 'Le launcher est à jour.'
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    sendUpdateStatus({
      status: 'downloading',
      progress: Math.round(progressObj.percent || 0),
      message: `Téléchargement : ${Math.round(progressObj.percent || 0)}%`
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      status: 'downloaded',
      version: info.version,
      message: `Mise à jour v${info.version} prête à être installée.`
    });
  });

  autoUpdater.on('error', (err) => {
    sendUpdateStatus({
      status: 'error',
      message: err ? err.message : 'Impossible de vérifier les mises à jour.'
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 760,
    minWidth: 1020,
    minHeight: 660,
    frame: false,
    backgroundColor: '#0c0d11',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}

app.whenReady().then(() => {
  setupAutoUpdater();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window controls
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('app:open-external', (_e, url) => shell.openExternal(url));

// Auto-updater IPC
ipcMain.handle('updater:check', async () => {
  if (isDev) {
    // In dev mode, check GitHub releases if configured, otherwise report up-to-date
    sendUpdateStatus({ status: 'checking', message: 'Vérification des mises à jour...' });
    await new Promise((r) => setTimeout(r, 700));
    sendUpdateStatus({
      status: 'up-to-date',
      version: app.getVersion(),
      message: 'Mode développement — launcher à jour.'
    });
    return { ok: true };
  }

  try {
    await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    sendUpdateStatus({ status: 'error', message: err.message });
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('updater:download', async () => {
  try {
    await autoUpdater.downloadUpdate();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('updater:install', () => {
  autoUpdater.quitAndInstall(false, true);
});

// Launcher Data & Admin GitHub Sync
ipcMain.handle('data:get', async () => {
  return githubSync.fetchRemoteLauncherData();
});

ipcMain.handle('admin:status', () => {
  const cfg = store.getAdminConfig();
  if (!cfg) return { isAdmin: false };
  return {
    isAdmin: true,
    owner: cfg.owner,
    repo: cfg.repo,
    branch: cfg.branch,
    dataPath: cfg.dataPath
  };
});

ipcMain.handle('admin:save', async (_e, payload) => {
  const info = await githubSync.verifyAdminAccess(payload);
  store.saveAdminConfig({
    owner: payload.owner.trim(),
    repo: payload.repo.trim(),
    branch: payload.branch?.trim() || info.defaultBranch,
    dataPath: payload.dataPath?.trim() || 'launcher-data.json',
    token: payload.token.trim()
  });
  return { ok: true, fullName: info.fullName };
});

ipcMain.handle('admin:logout', () => {
  store.clearAdminConfig();
  return { ok: true };
});

ipcMain.handle('admin:publish', async (_e, newData) => {
  const saved = await githubSync.publishLauncherData(newData);
  return { ok: true, data: saved };
});

// Accounts (Microsoft + Crack)
ipcMain.handle('accounts:get', () => store.getAccountsState());

ipcMain.handle('accounts:login-ms', async () => {
  const account = await mcLauncher.loginMicrosoftAccount();
  const state = store.getAccountsState();
  const existingIdx = state.accounts.findIndex((a) => a.id === account.id);
  if (existingIdx !== -1) {
    state.accounts[existingIdx] = account;
  } else {
    state.accounts.push(account);
  }
  state.activeId = account.id;
  store.saveAccountsState(state);
  return state;
});

ipcMain.handle('accounts:add-crack', (_e, username) => {
  const clean = String(username || '').trim();
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(clean)) {
    throw new Error('Le pseudo crack doit contenir 3 à 16 caractères (lettres, chiffres, _).');
  }
  const state = store.getAccountsState();
  const id = `crack-${clean.toLowerCase()}`;
  const existing = state.accounts.find((a) => a.id === id);
  if (!existing) {
    state.accounts.push({
      id,
      type: 'crack',
      username: clean
    });
  }
  state.activeId = id;
  store.saveAccountsState(state);
  return state;
});

ipcMain.handle('accounts:set-active', (_e, id) => {
  const state = store.getAccountsState();
  state.activeId = id;
  store.saveAccountsState(state);
  return state;
});

ipcMain.handle('accounts:remove', (_e, id) => {
  const state = store.getAccountsState();
  state.accounts = state.accounts.filter((a) => a.id !== id);
  if (state.activeId === id) {
    state.activeId = state.accounts[0]?.id || null;
  }
  store.saveAccountsState(state);
  return state;
});

// Minecraft Server Ping
ipcMain.handle('server:ping', async (_e, { ip, port }) => {
  if (!ip) return { online: false, playersOnline: 0, playersMax: 0 };
  try {
    const result = await util.status(ip, Number(port) || 25565, { timeout: 3000 });
    return {
      online: true,
      playersOnline: result.players.online,
      playersMax: result.players.max,
      latency: result.roundTripLatency
    };
  } catch {
    return { online: false, playersOnline: 0, playersMax: 0 };
  }
});

// Settings
ipcMain.handle('settings:get', () => store.getSettings());
ipcMain.handle('settings:save', (_e, settings) => {
  store.saveSettings(settings);
  return settings;
});

// Launch Minecraft
ipcMain.handle('mc:launch', async (_e, server) => {
  const accountsState = store.getAccountsState();
  const activeAccount = accountsState.accounts.find((a) => a.id === accountsState.activeId);
  const settings = store.getSettings();

  await mcLauncher.launchMinecraft({
    server,
    account: activeAccount,
    settings,
    onStatus: (payload) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('mc:status', payload);
      }
      if (payload.stage === 'running' && settings.closeOnLaunch && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.minimize();
      }
    }
  });
  return { ok: true };
});

