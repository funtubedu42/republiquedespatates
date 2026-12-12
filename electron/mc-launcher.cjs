const fs = require('fs');
const path = require('path');
const { Client, Authenticator } = require('minecraft-launcher-core');
const { Auth } = require('msmc');
const store = require('./store.cjs');

let activeGameProcess = null;

function isMcVersionAtLeast120(mcVersion) {
  const parts = String(mcVersion || '').split('.').map(Number);
  if (parts[0] > 1) return true;
  if (parts[0] === 1 && (parts[1] || 0) >= 20) return true;
  return false;
}

async function loginMicrosoftAccount() {
  const authManager = new Auth('select_account');
  const xboxManager = await authManager.launch('electron');
  const mcToken = await xboxManager.getMinecraft();
  const mclcAuth = mcToken.mclc();
  const refreshSave = xboxManager.save();

  return {
    id: `ms-${mclcAuth.uuid}`,
    type: 'microsoft',
    username: mclcAuth.name,
    uuid: mclcAuth.uuid,
    refreshSave,
    mclcAuth
  };
}

async function resolveAccountAuth(account) {
  if (!account) {
    throw new Error('Aucun compte sélectionné.');
  }

  if (account.type === 'crack') {
    return Authenticator.getAuth(account.username);
  }

  if (account.type === 'microsoft') {
    if (account.refreshSave) {
      try {
        const authManager = new Auth('select_account');
        const xboxManager = await authManager.refresh(account.refreshSave);
        const mcToken = await xboxManager.getMinecraft();
        const freshMclc = mcToken.mclc();
        // Update stored refresh token
        const state = store.getAccountsState();
        const idx = state.accounts.findIndex((a) => a.id === account.id);
        if (idx !== -1) {
          state.accounts[idx] = {
            ...state.accounts[idx],
            username: freshMclc.name,
            refreshSave: xboxManager.save(),
            mclcAuth: freshMclc
          };
          store.saveAccountsState(state);
        }
        return freshMclc;
      } catch (err) {
        console.warn('[mc-launcher] MS refresh failed, trying cached token:', err.message);
      }
    }
    if (account.mclcAuth) {
      return account.mclcAuth;
    }
    throw new Error('Session Microsoft expirée. Veuillez vous reconnecter.');
  }

  throw new Error('Type de compte inconnu.');
}

async function ensureFabricProfile(gameDir, mcVersion, requestedLoaderVersion) {
  let loaderVersion = requestedLoaderVersion;
  if (!loaderVersion) {
    const loadersRes = await fetch(`https://meta.fabricmc.net/v2/versions/loader/${mcVersion}`);
    if (!loadersRes.ok) {
      throw new Error(`Impossible de récupérer les versions Fabric pour ${mcVersion}.`);
    }
    const loaders = await loadersRes.json();
    if (!loaders.length) {
      throw new Error(`Aucune version Fabric disponible pour Minecraft ${mcVersion}.`);
    }
    loaderVersion = loaders[0].loader.version;
  }

  const customId = `fabric-loader-${loaderVersion}-${mcVersion}`;
  const versionDir = path.join(gameDir, 'versions', customId);
  const versionJsonPath = path.join(versionDir, `${customId}.json`);

  if (!fs.existsSync(versionJsonPath)) {
    const profileUrl = `https://meta.fabricmc.net/v2/versions/loader/${mcVersion}/${loaderVersion}/profile/json`;
    const profileRes = await fetch(profileUrl);
    if (!profileRes.ok) {
      throw new Error(`Échec du téléchargement du profil Fabric ${loaderVersion}.`);
    }
    const profileJson = await profileRes.json();
    fs.mkdirSync(versionDir, { recursive: true });
    fs.writeFileSync(versionJsonPath, JSON.stringify(profileJson, null, 2), 'utf-8');
  }

  return customId;
}

async function launchMinecraft({ server, account, settings, onStatus }) {
  if (activeGameProcess) {
    throw new Error('Minecraft est déjà en cours d’exécution.');
  }

  const emit = (stage, message, progress = null) => {
    if (onStatus) onStatus({ stage, message, progress });
  };

  emit('auth', 'Vérification du compte...', 5);
  const authorization = await resolveAccountAuth(account);

  const gameDir = settings.gameDir;
  fs.mkdirSync(gameDir, { recursive: true });

  const versionOpts = {
    number: server.mcVersion,
    type: 'release'
  };

  if (server.loader === 'fabric') {
    emit('prepare', `Préparation de Fabric (${server.mcVersion})...`, 12);
    const customId = await ensureFabricProfile(gameDir, server.mcVersion, server.loaderVersion);
    versionOpts.custom = customId;
  }

  const port = Number(server.port) || 25565;
  const useQuickPlay = isMcVersionAtLeast120(server.mcVersion);

  const launchOpts = {
    authorization,
    root: gameDir,
    version: versionOpts,
    memory: {
      min: settings.minRam || '2G',
      max: settings.maxRam || '4G'
    },
    window: {
      width: Number(settings.width) || 1280,
      height: Number(settings.height) || 720
    },
    ...(settings.javaPath ? { javaPath: settings.javaPath } : {}),
    ...(server.ip
      ? useQuickPlay
        ? { quickPlay: { type: 'multiplayer', identifier: `${server.ip}:${port}` } }
        : { server: { host: server.ip, port: String(port) } }
      : {})
  };

  emit('download', `Téléchargement / vérification de Minecraft ${server.mcVersion}...`, 20);

  const launcher = new Client();

  launcher.on('progress', (e) => {
    const pct = e.total > 0 ? Math.min(95, 20 + Math.round((e.task / e.total) * 75)) : 50;
    emit('download', `Téléchargement (${e.type || 'fichiers'}) : ${e.task}/${e.total}`, pct);
  });

  launcher.on('debug', (msg) => {
    if (typeof msg === 'string' && msg.includes('Launching')) {
      emit('launching', `Connexion directe à ${server.ip}:${port}...`, 98);
    }
  });

  launcher.on('data', (line) => {
    if (typeof line === 'string' && line.includes('Setting user:')) {
      emit('running', `Jeu lancé — connexion à ${server.name}`, 100);
    }
  });

  launcher.on('close', (code) => {
    activeGameProcess = null;
    emit('closed', code === 0 ? 'Jeu fermé.' : `Jeu fermé (code ${code}).`, 0);
  });

  activeGameProcess = await launcher.launch(launchOpts);
  emit('running', `Minecraft lancé sur ${server.name} !`, 100);
  return { ok: true };
}

module.exports = {
  loginMicrosoftAccount,
  launchMinecraft
};

