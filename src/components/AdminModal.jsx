import React, { useState, useEffect } from 'react';
import { X, Lock, Unlock, Plus, Trash2, UploadCloud, Newspaper, Server, LogOut } from 'lucide-react';

export default function AdminModal({
  open,
  adminStatus,
  launcherData,
  onClose,
  onVerifyAndSaveAdmin,
  onLogoutAdmin,
  onPublishData
}) {
  const [tab, setTab] = useState('news');
  const [owner, setOwner] = useState(launcherData?.github?.owner || 'funtubedu42');
  const [repo, setRepo] = useState(launcherData?.github?.repo || 'republiquedespatates');
  const [branch, setBranch] = useState(launcherData?.github?.branch || 'main');
  const [token, setToken] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [draftNews, setDraftNews] = useState([]);
  const [draftServers, setDraftServers] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState('');

  // New news form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsTag, setNewsTag] = useState('ÉVÉNEMENT');
  const [newsContent, setNewsContent] = useState('');
  const [newsImage, setNewsImage] = useState('');

  // New server form
  const [srvName, setSrvName] = useState('');
  const [srvSub, setSrvSub] = useState('');
  const [srvIp, setSrvIp] = useState('');
  const [srvPort, setSrvPort] = useState('25565');
  const [srvMc, setSrvMc] = useState('1.21.4');
  const [srvLoader, setSrvLoader] = useState('vanilla');
  const [srvLoaderLabel, setSrvLoaderLabel] = useState('PAPER / VANILLA');
  const [srvLoaderVer, setSrvLoaderVer] = useState('');
  const [srvEvent, setSrvEvent] = useState('');

  useEffect(() => {
    if (open && launcherData) {
      setDraftNews(launcherData.news || []);
      setDraftServers(launcherData.servers || []);
      if (launcherData.github?.owner && launcherData.github.owner !== 'TON_PSEUDO_GITHUB') {
        setOwner(launcherData.github.owner);
      }
      if (launcherData.github?.repo) setRepo(launcherData.github.repo);
      setPublishMsg('');
      setAuthError('');
    }
  }, [open, launcherData]);

  if (!open) return null;

  const handleUnlock = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await onVerifyAndSaveAdmin({ owner, repo, branch, dataPath: 'launcher-data.json', token });
      setToken('');
    } catch (err) {
      setAuthError(err.message || 'Impossible de vérifier le token GitHub.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddNews = (e) => {
    e.preventDefault();
    if (!newsTitle.trim()) return;
    const tagColors = {
      'ÉVÉNEMENT': 'amber',
      MAJ: 'emerald',
      IMPORTANT: 'red',
      INFO: 'blue'
    };
    const item = {
      id: `news-${Date.now()}`,
      tag: newsTag,
      tagColor: tagColors[newsTag] || 'amber',
      title: newsTitle.trim(),
      content: newsContent.trim(),
      imageUrl: newsImage.trim(),
      createdAt: new Date().toISOString()
    };
    setDraftNews([item, ...draftNews]);
    setNewsTitle('');
    setNewsContent('');
    setNewsImage('');
  };

  const handleAddServer = (e) => {
    e.preventDefault();
    if (!srvName.trim() || !srvIp.trim()) return;
    const item = {
      id: `srv-${Date.now()}`,
      name: srvName.trim(),
      subtitle: srvSub.trim() || 'Serveur République des Patates',
      ip: srvIp.trim(),
      port: Number(srvPort) || 25565,
      mcVersion: srvMc.trim() || '1.21.4',
      loader: srvLoader,
      loaderLabel: srvLoaderLabel.trim() || srvLoader.toUpperCase(),
      loaderVersion: srvLoaderVer.trim(),
      eventTitle: srvEvent.trim(),
      eventDate: '',
      bannerUrl: ''
    };
    setDraftServers([...draftServers, item]);
    setSrvName('');
    setSrvSub('');
    setSrvIp('');
    setSrvPort('25565');
    setSrvEvent('');
  };

  const handlePublish = async () => {
    setPublishing(true);
    setPublishMsg('');
    try {
      await onPublishData({
        ...launcherData,
        servers: draftServers,
        news: draftNews
      });
      setPublishMsg('Publié sur GitHub avec succès ! Tes potes verront la mise à jour au lancement.');
    } catch (err) {
      setPublishMsg(`Erreur : ${err.message}`);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.lockBadge}>
              {adminStatus?.isAdmin ? <Unlock size={16} color="#22c55e" /> : <Lock size={16} color="#f5b942" />}
            </div>
            <div>
              <h3 style={styles.title}>Espace Admin — République des Patates</h3>
              <p style={styles.subtitle}>
                {adminStatus?.isAdmin
                  ? `Connecté à ${adminStatus.owner}/${adminStatus.repo}`
                  : 'Réservé à l’administrateur pour publier les actualités et serveurs'}
              </p>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {!adminStatus?.isAdmin ? (
          <form onSubmit={handleUnlock} style={styles.authForm}>
            {authError && <div style={styles.errorBox}>{authError}</div>}
            <div style={styles.row2}>
              <div style={styles.field}>
                <label style={styles.label}>Pseudo / Org GitHub</label>
                <input
                  type="text"
                  placeholder="Ex: MonPseudo"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Nom du dépôt GitHub</label>
                <input
                  type="text"
                  placeholder="republique-des-patates-launcher"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Token GitHub Personnel (PAT avec droit repo)</label>
              <input
                type="password"
                placeholder="ghp_..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                style={styles.input}
                required
              />
              <span style={styles.hint}>
                Stocké localement et chiffré sur ton PC uniquement. Tes potes n’y ont pas accès.
              </span>
            </div>
            <button type="submit" style={styles.primaryBtn} disabled={authLoading}>
              {authLoading ? 'Vérification...' : 'Déverrouiller l’espace Admin'}
            </button>
          </form>
        ) : (
          <div>
            <div style={styles.tabBar}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  style={{ ...styles.tabBtn, ...(tab === 'news' ? styles.tabActive : {}) }}
                  onClick={() => setTab('news')}
                >
                  <Newspaper size={14} /> Actualités ({draftNews.length})
                </button>
                <button
                  style={{ ...styles.tabBtn, ...(tab === 'servers' ? styles.tabActive : {}) }}
                  onClick={() => setTab('servers')}
                >
                  <Server size={14} /> Serveurs ({draftServers.length})
                </button>
              </div>
              <button style={styles.logoutBtn} onClick={onLogoutAdmin} title="Déconnecter l'admin">
                <LogOut size={14} /> Déconnexion
              </button>
            </div>

            {tab === 'news' ? (
              <div style={styles.bodyGrid}>
                <form onSubmit={handleAddNews} style={styles.formCard}>
                  <div style={styles.cardHeading}>Nouvelle actualité</div>
                  <div style={styles.row2}>
                    <input
                      placeholder="Titre de l'actu"
                      value={newsTitle}
                      onChange={(e) => setNewsTitle(e.target.value)}
                      style={styles.input}
                      required
                    />
                    <select value={newsTag} onChange={(e) => setNewsTag(e.target.value)} style={styles.input}>
                      <option value="ÉVÉNEMENT">ÉVÉNEMENT</option>
                      <option value="MAJ">MAJ</option>
                      <option value="IMPORTANT">IMPORTANT</option>
                      <option value="INFO">INFO</option>
                    </select>
                  </div>
                  <textarea
                    placeholder="Contenu détaillé de l'actualité..."
                    value={newsContent}
                    onChange={(e) => setNewsContent(e.target.value)}
                    style={{ ...styles.input, minHeight: '64px', resize: 'vertical' }}
                  />
                  <input
                    placeholder="URL image de fond (optionnel)"
                    value={newsImage}
                    onChange={(e) => setNewsImage(e.target.value)}
                    style={styles.input}
                  />
                  <button type="submit" style={styles.addBtn}>
                    <Plus size={14} /> Ajouter à la liste
                  </button>
                </form>

                <div style={styles.listCard}>
                  {draftNews.map((n) => (
                    <div key={n.id} style={styles.listItem}>
                      <div style={{ minWidth: 0 }}>
                        <span style={styles.miniTag}>{n.tag}</span>
                        <div style={styles.itemTitle}>{n.title}</div>
                      </div>
                      <button
                        style={styles.trashBtn}
                        onClick={() => setDraftNews(draftNews.filter((x) => x.id !== n.id))}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={styles.bodyGrid}>
                <form onSubmit={handleAddServer} style={styles.formCard}>
                  <div style={styles.cardHeading}>Ajouter un serveur</div>
                  <div style={styles.row2}>
                    <input
                      placeholder="Nom (ex: Survie Patates)"
                      value={srvName}
                      onChange={(e) => setSrvName(e.target.value)}
                      style={styles.input}
                      required
                    />
                    <input
                      placeholder="Sous-titre (ex: Plugins & Éco)"
                      value={srvSub}
                      onChange={(e) => setSrvSub(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.row2}>
                    <input
                      placeholder="IP (ex: play.monserv.fr)"
                      value={srvIp}
                      onChange={(e) => setSrvIp(e.target.value)}
                      style={styles.input}
                      required
                    />
                    <input
                      placeholder="Port (25565)"
                      value={srvPort}
                      onChange={(e) => setSrvPort(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.row3}>
                    <input
                      placeholder="Version MC (1.21.4)"
                      value={srvMc}
                      onChange={(e) => setSrvMc(e.target.value)}
                      style={styles.input}
                    />
                    <select
                      value={srvLoader}
                      onChange={(e) => {
                        setSrvLoader(e.target.value);
                        setSrvLoaderLabel(
                          e.target.value === 'vanilla' ? 'PAPER / VANILLA' : e.target.value.toUpperCase()
                        );
                      }}
                      style={styles.input}
                    >
                      <option value="vanilla">Vanilla / Plugins</option>
                      <option value="fabric">Fabric</option>
                      <option value="forge">Forge</option>
                    </select>
                    <input
                      placeholder="Label (ex: PAPER)"
                      value={srvLoaderLabel}
                      onChange={(e) => setSrvLoaderLabel(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.row2}>
                    <input
                      placeholder="Version loader (optionnel)"
                      value={srvLoaderVer}
                      onChange={(e) => setSrvLoaderVer(e.target.value)}
                      style={styles.input}
                    />
                    <input
                      placeholder="Événement à venir (optionnel)"
                      value={srvEvent}
                      onChange={(e) => setSrvEvent(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <button type="submit" style={styles.addBtn}>
                    <Plus size={14} /> Ajouter le serveur
                  </button>
                </form>

                <div style={styles.listCard}>
                  {draftServers.map((s) => (
                    <div key={s.id} style={styles.listItem}>
                      <div style={{ minWidth: 0 }}>
                        <span style={styles.miniTag}>{s.mcVersion} • {s.loaderLabel || s.loader}</span>
                        <div style={styles.itemTitle}>{s.name}</div>
                        <div style={styles.itemSub}>{s.ip}:{s.port}</div>
                      </div>
                      <button
                        style={styles.trashBtn}
                        onClick={() => setDraftServers(draftServers.filter((x) => x.id !== s.id))}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={styles.publishBar}>
              <div style={styles.publishMsg}>{publishMsg}</div>
              <button style={styles.publishBtn} onClick={handlePublish} disabled={publishing}>
                <UploadCloud size={16} />
                {publishing ? 'Publication...' : 'Publier sur GitHub pour tous'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(6, 7, 10, 0.82)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 95
  },
  modal: {
    width: '720px',
    maxWidth: '94vw',
    backgroundColor: '#14161e',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '18px',
    padding: '24px',
    boxShadow: '0 24px 60px rgba(0,0,0,0.7)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '18px'
  },
  lockBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontSize: '17px', fontWeight: 700, color: '#f4f5f7' },
  subtitle: { fontSize: '12px', color: '#9aa0ae', marginTop: '2px' },
  closeBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: 'none',
    color: '#9aa0ae',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  authForm: { display: 'flex', flexDirection: 'column', gap: '14px' },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    color: '#fca5a5',
    fontSize: '12.5px',
    padding: '10px 12px',
    borderRadius: '10px'
  },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  row3: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', fontWeight: 600, color: '#9aa0ae' },
  hint: { fontSize: '11px', color: '#656b7a' },
  input: {
    backgroundColor: '#0e1015',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '9px',
    padding: '9px 11px',
    color: '#f4f5f7',
    fontSize: '12.5px',
    outline: 'none',
    width: '100%'
  },
  primaryBtn: {
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '10px',
    padding: '11px 18px',
    fontWeight: 700,
    fontSize: '13px',
    cursor: 'pointer',
    alignSelf: 'flex-end'
  },
  tabBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '14px'
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: 'rgba(255,255,255,0.04)',
    color: '#9aa0ae',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '9px',
    padding: '8px 14px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  tabActive: {
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    borderColor: '#ffffff'
  },
  logoutBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'transparent',
    color: '#ef4444',
    border: '1px solid rgba(239,68,68,0.25)',
    borderRadius: '8px',
    padding: '6px 11px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  bodyGrid: {
    display: 'grid',
    gridTemplateColumns: '1.15fr 0.85fr',
    gap: '14px'
  },
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '12px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  cardHeading: { fontSize: '13px', fontWeight: 700, color: '#f4f5f7' },
  addBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    backgroundColor: '#f5b942',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '9px',
    padding: '9px 12px',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  listCard: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '12px',
    padding: '10px',
    maxHeight: '270px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '9px 10px',
    borderRadius: '9px',
    backgroundColor: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.06)'
  },
  miniTag: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#f5b942',
    letterSpacing: '0.04em'
  },
  itemTitle: {
    fontSize: '12.5px',
    fontWeight: 600,
    color: '#f4f5f7',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  itemSub: { fontSize: '11px', color: '#9aa0ae' },
  trashBtn: {
    background: 'transparent',
    border: 'none',
    color: '#9aa0ae',
    cursor: 'pointer',
    padding: '4px'
  },
  publishBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '16px',
    paddingTop: '14px',
    borderTop: '1px solid rgba(255,255,255,0.08)'
  },
  publishMsg: { fontSize: '12px', color: '#22c55e', maxWidth: '60%' },
  publishBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 18px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer'
  }
};

