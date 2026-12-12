const store = require('./store.cjs');

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'RepubliqueDesPatates-Launcher',
      'Cache-Control': 'no-cache',
      ...headers
    }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchRemoteLauncherData() {
  const cached = store.getCachedLauncherData();
  const adminCfg = store.getAdminConfig();
  const gh = adminCfg || cached.github || {};

  if (!gh.owner || !gh.repo || gh.owner === 'TON_PSEUDO_GITHUB') {
    return { data: cached, source: 'local' };
  }

  const branch = gh.branch || 'main';
  const dataPath = gh.dataPath || 'launcher-data.json';
  const rawUrl = `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/${branch}/${dataPath}?t=${Date.now()}`;

  try {
    const remoteData = await fetchJson(rawUrl);
    if (remoteData && Array.isArray(remoteData.servers) && Array.isArray(remoteData.news)) {
      store.setCachedLauncherData(remoteData);
      return { data: remoteData, source: 'github' };
    }
  } catch (err) {
    console.warn('[github-sync] Remote fetch failed, using cache:', err.message);
  }
  return { data: cached, source: 'cache' };
}

async function verifyAdminAccess({ owner, repo, token }) {
  if (!owner || !repo || !token) {
    throw new Error('Owner, dépôt GitHub et Token requis.');
  }
  const repoInfo = await fetchJson(`https://api.github.com/repos/${owner}/${repo}`, {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json'
  });

  if (!repoInfo.permissions || !repoInfo.permissions.push) {
    throw new Error("Ce token n'a pas les droits d'écriture (push) sur ce dépôt.");
  }
  return {
    fullName: repoInfo.full_name,
    defaultBranch: repoInfo.default_branch || 'main'
  };
}

async function publishLauncherData(newData) {
  const adminCfg = store.getAdminConfig();
  if (!adminCfg) {
    throw new Error('Mode Admin non configuré.');
  }

  const { owner, repo, branch, dataPath, token } = adminCfg;
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${dataPath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'RepubliqueDesPatates-Launcher'
  };

  // Get existing file SHA if present
  let sha;
  const checkRes = await fetch(`${apiUrl}?ref=${branch}`, { headers });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    sha = existing.sha;
  }

  const payloadToWrite = {
    ...newData,
    github: {
      owner,
      repo,
      branch,
      dataPath
    }
  };

  const contentBase64 = Buffer.from(JSON.stringify(payloadToWrite, null, 2), 'utf-8').toString('base64');
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `chore(launcher): mise à jour des actus/serveurs (${new Date().toISOString()})`,
      content: contentBase64,
      branch,
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`Erreur GitHub (${putRes.status}): ${errText.slice(0, 200)}`);
  }

  store.setCachedLauncherData(payloadToWrite);
  return payloadToWrite;
}

module.exports = {
  fetchRemoteLauncherData,
  verifyAdminAccess,
  publishLauncherData
};

