const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');

function getUserDataPath(filename) {
  return path.join(app.getPath('userData'), filename);
}

function readJson(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (err) {
    console.error(`[store] Failed to read ${filePath}:`, err.message);
  }
  return fallback;
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function getDefaultLauncherData() {
  const bundledPath = path.join(__dirname, '..', 'launcher-data.json');
  return readJson(bundledPath, {
    github: { owner: '', repo: '', branch: 'main', dataPath: 'launcher-data.json' },
    servers: [],
    news: []
  });
}

function getCachedLauncherData() {
  const cachePath = getUserDataPath('launcher-data-cache.json');
  return readJson(cachePath, getDefaultLauncherData());
}

function setCachedLauncherData(data) {
  writeJson(getUserDataPath('launcher-data-cache.json'), data);
}

function getAccountsState() {
  return readJson(getUserDataPath('accounts.json'), {
    activeId: null,
    accounts: []
  });
}

function saveAccountsState(state) {
  writeJson(getUserDataPath('accounts.json'), state);
}

function getSettings() {
  const defaultGameDir = path.join(app.getPath('appData'), '.republique-des-patates');
  return readJson(getUserDataPath('settings.json'), {
    minRam: '2G',
    maxRam: '4G',
    javaPath: '',
    gameDir: defaultGameDir,
    closeOnLaunch: false,
    width: 1280,
    height: 720
  });
}

function saveSettings(settings) {
  writeJson(getUserDataPath('settings.json'), settings);
}

function saveAdminConfig({ owner, repo, branch, dataPath, token }) {
  const canEncrypt = safeStorage.isEncryptionAvailable();
  const payload = {
    owner,
    repo,
    branch: branch || 'main',
    dataPath: dataPath || 'launcher-data.json',
    encrypted: canEncrypt,
    tokenData: canEncrypt
      ? safeStorage.encryptString(token).toString('base64')
      : token
  };
  writeJson(getUserDataPath('admin-config.json'), payload);
}

function getAdminConfig() {
  const raw = readJson(getUserDataPath('admin-config.json'), null);
  if (!raw || !raw.tokenData) return null;
  try {
    const token = raw.encrypted && safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(Buffer.from(raw.tokenData, 'base64'))
      : raw.tokenData;
    return {
      owner: raw.owner,
      repo: raw.repo,
      branch: raw.branch || 'main',
      dataPath: raw.dataPath || 'launcher-data.json',
      token
    };
  } catch (err) {
    console.error('[store] Failed to decrypt admin token:', err.message);
    return null;
  }
}

function clearAdminConfig() {
  const p = getUserDataPath('admin-config.json');
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

module.exports = {
  getDefaultLauncherData,
  getCachedLauncherData,
  setCachedLauncherData,
  getAccountsState,
  saveAccountsState,
  getSettings,
  saveSettings,
  saveAdminConfig,
  getAdminConfig,
  clearAdminConfig
};

