import React, { useEffect, useState, useCallback } from 'react';
import {
  Home,
  Server,
  Settings,
  Shield,
  Play,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Square,
  X,
  Pencil,
  Wifi,
  WifiOff,
  Loader2
} from 'lucide-react';
import SkinViewer from './components/SkinViewer.jsx';
import UpdateModal from './components/UpdateModal.jsx';
import AccountModal from './components/AccountModal.jsx';
import AdminModal from './components/AdminModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';

const api = window.patateAPI;

function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Récemment';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

const TAG_STYLES = {
  amber: { bg: 'rgba(245, 185, 66, 0.2)', color: '#f5b942', border: 'rgba(245, 185, 66, 0.35)' },
  emerald: { bg: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', border: 'rgba(34, 197, 94, 0.35)' },
  red: { bg: 'rgba(239, 68, 68, 0.22)', color: '#f87171', border: 'rgba(239, 68, 68, 0.38)' },
  blue: { bg: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.35)' }
};

export default function App() {
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [activeNav, setActiveNav] = useState('home');
  const [launcherData, setLauncherData] = useState({ servers: [], news: [], github: {} });
  const [selectedServerId, setSelectedServerId] = useState(null);
  const [serverPing, setServerPing] = useState({ online: false, playersOnline: 0, playersMax: 0 });

  const [accountsState, setAccountsState] = useState({ activeId: null, accounts: [] });
  const [settings, setSettings] = useState(null);
  const [adminStatus, setAdminStatus] = useState({ isAdmin: false });

  const [updateState, setUpdateState] = useState({
    visible: true,
    status: 'checking',
    message: 'Vérification des mises à jour...'
  });

  const [launchState, setLaunchState] = useState({
    isLaunching: false,
    stage: 'idle',
    message: 'Prêt à jouer',
    progress: 0
  });

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedNews, setSelectedNews] = useState(null);
  const [newsOffset, setNewsOffset] = useState(0);

  const activeAccount = accountsState.accounts.find((a) => a.id === accountsState.activeId) || null;
  const servers = launcherData.servers || [];
  const selectedServer = servers.find((s) => s.id === selectedServerId) || servers[0] || null;
  const newsList = launcherData.news || [];

  const loadInitialData = useCallback(async () => {
    if (!api) return;
    const [ver, dataRes, accs, sett, adm] = await Promise.all([
      api.getAppVersion(),
      api.getLauncherData(),
      api.getAccounts(),
      api.getSettings(),
      api.getAdminStatus()
    ]);

    setAppVersion(ver);
    setLauncherData(dataRes.data);
    if (dataRes.data?.servers?.length) {
      setSelectedServerId((prev) => prev || dataRes.data.servers[0].id);
    }
    setAccountsState(accs);
    setSettings(sett);
    setAdminStatus(adm);
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Auto-updater listener & startup check
  useEffect(() => {
    if (!api) return;
    const unsubUpdate = api.onUpdateStatus((payload) => {
      setUpdateState((prev) => ({
        ...prev,
        visible: true,
        ...payload
      }));
      if (payload.status === 'up-to-date') {
        setTimeout(() => {
          setUpdateState((prev) => (prev.status === 'up-to-date' ? { ...prev, visible: false } : prev));
        }, 1100);
      }
    });

    const unsubLaunch = api.onLaunchStatus((payload) => {
      if (payload.stage === 'closed') {
        setLaunchState({ isLaunching: false, stage: 'idle', message: 'Prêt à jouer', progress: 0 });
      } else {
        setLaunchState({
          isLaunching: payload.stage !== 'running',
          stage: payload.stage,
          message: payload.message,
          progress: payload.progress ?? 0
        });
      }
    });

    api.checkForUpdates();

    return () => {
      unsubUpdate();
      unsubLaunch();
    };
  }, []);

  // Ping selected server every 20s
  useEffect(() => {
    if (!api || !selectedServer) return;
    let cancelled = false;
    const doPing = async () => {
      const res = await api.pingServer(selectedServer.ip, selectedServer.port);
      if (!cancelled) setServerPing(res);
    };
    doPing();
    const timer = setInterval(doPing, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [selectedServer]);

  const handlePlay = async () => {
    if (!selectedServer) return;
    if (!activeAccount) {
      setAccountModalOpen(true);
      return;
    }
    try {
      setLaunchState({
        isLaunching: true,
        stage: 'preparing',
        message: `Préparation de ${selectedServer.name}...`,
        progress: 5
      });
      await api.launchServer(selectedServer);
    } catch (err) {
      setLaunchState({
        isLaunching: false,
        stage: 'error',
        message: err.message || 'Erreur lors du lancement.',
        progress: 0
      });
    }
  };

  const visibleNews = newsList.slice(newsOffset, newsOffset + 3);
  const canPrevNews = newsOffset > 0;
  const canNextNews = newsOffset + 3 < newsList.length;

  return (
    <div style={styles.shell}>
      {/* Top Window Bar */}
      <header style={styles.topbar} className="drag-region">
        <div style={styles.topbarLeft} className="no-drag">
          <div style={styles.brandPill}>
            <span style={styles.potatoDot}>🥔</span>
            <span style={styles.brandName}>République des Patates</span>
          </div>

          <div style={styles.onlinePill}>
            <span
              style={{
                ...styles.statusDot,
                backgroundColor: serverPing.online ? '#22c55e' : '#656b7a'
              }}
            />
            <span>
              {serverPing.online
                ? `${serverPing.playersOnline} joueur${serverPing.playersOnline > 1 ? 's' : ''} en ligne`
                : 'Serveur hors ligne'}
            </span>
          </div>
        </div>

        <div style={styles.windowControls} className="no-drag">
          <button style={styles.winBtn} onClick={() => api?.minimize()} title="Réduire">
            <Minus size={14} />
          </button>
          <button style={styles.winBtn} onClick={() => api?.maximize()} title="Agrandir">
            <Square size={12} />
          </button>
          <button style={{ ...styles.winBtn, ...styles.winClose }} onClick={() => api?.close()} title="Fermer">
            <X size={15} />
          </button>
        </div>
      </header>

      <div style={styles.body}>
        {/* Left Sidebar */}
        <aside style={styles.sidebar}>
          <div style={styles.navTop}>
            <button
              style={{ ...styles.navBtn, ...(activeNav === 'home' ? styles.navBtnActive : {}) }}
              onClick={() => setActiveNav('home')}
              title="Accueil"
            >
              <Home size={19} />
            </button>
            <button
              style={{ ...styles.navBtn, ...(activeNav === 'servers' ? styles.navBtnActive : {}) }}
              onClick={() => setActiveNav('servers')}
              title="Tous les serveurs"
            >
              <Server size={19} />
            </button>
            <button
              style={styles.navBtn}
              onClick={() => setSettingsModalOpen(true)}
              title="Paramètres"
            >
              <Settings size={19} />
            </button>
          </div>

          <div style={styles.navBottom}>
            <button
              style={{
                ...styles.navBtn,
                color: adminStatus.isAdmin ? '#22c55e' : '#656b7a'
              }}
              onClick={() => setAdminModalOpen(true)}
              title="Espace Admin (Actualités & Serveurs)"
            >
              <Shield size={18} />
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main style={styles.main}>
          {activeNav === 'servers' ? (
            <div style={styles.serversPage}>
              <div style={styles.pageHeader}>
                <div>
                  <h1 style={styles.pageTitle}>Serveurs de la République</h1>
                  <p style={styles.pageSub}>
                    Sélectionne un serveur pour te connecter directement en jeu.
                  </p>
                </div>
                {adminStatus.isAdmin && (
                  <button style={styles.smallGhostBtn} onClick={() => setAdminModalOpen(true)}>
                    <Pencil size={13} /> Gérer les serveurs
                  </button>
                )}
              </div>

              <div style={styles.serversGrid}>
                {servers.map((srv) => {
                  const isSelected = selectedServer?.id === srv.id;
                  return (
                    <div
                      key={srv.id}
                      style={{
                        ...styles.serverCard,
                        borderColor: isSelected ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.07)'
                      }}
                      onClick={() => {
                        setSelectedServerId(srv.id);
                        setActiveNav('home');
                      }}
                    >
                      <div style={styles.serverCardTop}>
                        <span style={styles.loaderBadge}>{srv.loaderLabel || srv.loader?.toUpperCase()}</span>
                        <span style={styles.verText}>MC {srv.mcVersion}</span>
                      </div>
                      <h3 style={styles.serverCardName}>{srv.name}</h3>
                      <p style={styles.serverCardDesc}>{srv.subtitle}</p>
                      <div style={styles.serverCardFoot}>
                        <span style={styles.ipText}>{srv.ip}:{srv.port}</span>
                        <span style={styles.selectChip}>
                          {isSelected ? 'Sélectionné' : 'Choisir →'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Hero + Account Row */}
              <div style={styles.topGrid}>
                {/* Hero Card */}
                <section style={styles.heroCard}>
                  <div style={styles.heroGlow} />

                  {/* Top row: server switcher + account dropdown */}
                  <div style={styles.heroTopRow}>
                    <div style={styles.serverPills}>
                      {servers.map((srv) => {
                        const active = selectedServer?.id === srv.id;
                        return (
                          <button
                            key={srv.id}
                            style={{
                              ...styles.serverPill,
                              ...(active ? styles.serverPillActive : {})
                            }}
                            onClick={() => setSelectedServerId(srv.id)}
                          >
                            {srv.name}
                          </button>
                        );
                      })}
                    </div>

                    <button style={styles.accountPill} onClick={() => setAccountModalOpen(true)}>
                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(
                          activeAccount?.username || 'MHF_Steve'
                        )}/24`}
                        alt="avatar"
                        style={styles.miniAvatar}
                      />
                      <span>{activeAccount ? activeAccount.username : 'Connexion'}</span>
                      <ChevronDown size={14} color="#9aa0ae" />
                    </button>
                  </div>

                  {/* Hero Title */}
                  <div style={styles.heroCenter}>
                    <div style={styles.titleRow}>
                      <h1 style={styles.heroTitle}>
                        {selectedServer ? `Minecraft ${selectedServer.mcVersion}` : 'République des Patates'}
                      </h1>
                      {selectedServer && (
                        <span style={styles.heroBadge}>
                          {selectedServer.loaderLabel || selectedServer.loader?.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p style={styles.heroSubtitle}>
                      République des Patates
                      {selectedServer ? ` • ${selectedServer.name} (${selectedServer.ip})` : ''}
                    </p>

                    {selectedServer?.eventTitle && (
                      <div style={styles.eventBanner}>
                        <div style={styles.eventIcon}>
                          <Clock size={16} color="#f5b942" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={styles.eventLabel}>ÉVÉNEMENT À VENIR</div>
                          <div style={styles.eventText}>{selectedServer.eventTitle}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Play Button & Status */}
                  <div style={styles.heroActions}>
                    <button
                      style={{
                        ...styles.playBtn,
                        opacity: launchState.isLaunching ? 0.8 : 1
                      }}
                      onClick={handlePlay}
                      disabled={launchState.isLaunching || !selectedServer}
                    >
                      {launchState.isLaunching ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Play size={17} fill="#0b0c10" />
                      )}
                      <span>{launchState.isLaunching ? 'LANCEMENT...' : 'JOUER'}</span>
                    </button>

                    <div style={styles.launchStatus}>
                      <div style={styles.launchStatusMain}>
                        <span
                          style={{
                            ...styles.statusDot,
                            backgroundColor:
                              launchState.stage === 'error'
                                ? '#ef4444'
                                : launchState.isLaunching
                                ? '#f5b942'
                                : '#22c55e'
                          }}
                        />
                        <span>{launchState.message}</span>
                      </div>
                      <div style={styles.launchStatusSub}>
                        {launchState.isLaunching && launchState.progress > 0 ? (
                          <div style={styles.miniProgressTrack}>
                            <div
                              style={{
                                ...styles.miniProgressBar,
                                width: `${launchState.progress}%`
                              }}
                            />
                          </div>
                        ) : (
                          <span>
                            {selectedServer
                              ? `Connexion directe sur ${selectedServer.ip}:${selectedServer.port}`
                              : 'Aucun serveur configuré'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Right Account Panel */}
                <aside style={styles.accountCard}>
                  <div style={styles.skinWrap}>
                    <SkinViewer username={activeAccount?.username || 'MHF_Steve'} width={116} height={148} />
                  </div>

                  <div style={styles.accountInfo}>
                    <div style={styles.accountName}>
                      {activeAccount ? activeAccount.username : 'Non connecté'}
                    </div>
                    <div style={styles.accountType}>
                      {!activeAccount
                        ? 'Aucun compte actif'
                        : activeAccount.type === 'microsoft'
                        ? 'Compte Premium (Microsoft)'
                        : 'Compte Crack (Hors-ligne)'}
                    </div>
                  </div>

                  <button style={styles.manageBtn} onClick={() => setAccountModalOpen(true)}>
                    Gérer le compte
                  </button>

                  <div style={styles.serverInfoBox}>
                    <div style={styles.serverInfoHeader}>Serveur actif</div>
                    <div style={styles.serverInfoRow}>
                      <span style={styles.serverInfoName}>{selectedServer?.name || '—'}</span>
                      {serverPing.online ? (
                        <Wifi size={14} color="#22c55e" />
                      ) : (
                        <WifiOff size={14} color="#656b7a" />
                      )}
                    </div>
                  </div>
                </aside>
              </div>

              {/* Actualités Section */}
              <section style={styles.newsSection}>
                <div style={styles.newsHeader}>
                  <h2 style={styles.newsHeading}>Actualités</h2>
                  <div style={styles.newsControls}>
                    {adminStatus.isAdmin && (
                      <button style={styles.smallGhostBtn} onClick={() => setAdminModalOpen(true)}>
                        <Pencil size={12} /> Gérer les actus
                      </button>
                    )}
                    <button
                      style={{ ...styles.arrowBtn, opacity: canPrevNews ? 1 : 0.35 }}
                      disabled={!canPrevNews}
                      onClick={() => setNewsOffset((o) => Math.max(0, o - 1))}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      style={{ ...styles.arrowBtn, opacity: canNextNews ? 1 : 0.35 }}
                      disabled={!canNextNews}
                      onClick={() => setNewsOffset((o) => o + 1)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div style={styles.newsGrid}>
                  {visibleNews.map((item) => {
                    const tagStyle = TAG_STYLES[item.tagColor] || TAG_STYLES.amber;
                    return (
                      <article
                        key={item.id}
                        style={{
                          ...styles.newsCard,
                          backgroundImage: item.imageUrl
                            ? `linear-gradient(to top, rgba(14,16,21,0.96) 28%, rgba(14,16,21,0.45)), url(${item.imageUrl})`
                            : 'linear-gradient(135deg, #1b1f2c 0%, #12141c 100%)',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                        onClick={() => setSelectedNews(item)}
                      >
                        <div style={styles.newsCardTop}>
                          <span
                            style={{
                              ...styles.newsTag,
                              backgroundColor: tagStyle.bg,
                              color: tagStyle.color,
                              borderColor: tagStyle.border
                            }}
                          >
                            {item.tag}
                          </span>
                        </div>

                        <div style={styles.newsCardBottom}>
                          <h3 style={styles.newsTitle}>{item.title}</h3>
                          <span style={styles.newsTime}>{formatRelativeTime(item.createdAt)}</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Footer */}
          <footer style={styles.footer}>
            <span>Propulsé par <strong>République des Patates</strong> • v{appVersion}</span>
          </footer>
        </main>
      </div>

      {/* News Detail Modal */}
      {selectedNews && (
        <div style={styles.modalBackdrop} onClick={() => setSelectedNews(null)}>
          <div style={styles.newsModal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ ...styles.newsTag, ...TAG_STYLES[selectedNews.tagColor || 'amber'] }}>
                {selectedNews.tag}
              </span>
              <button style={styles.closeIconBtn} onClick={() => setSelectedNews(null)}>
                <X size={16} />
              </button>
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '6px' }}>{selectedNews.title}</h2>
            <div style={{ fontSize: '12px', color: '#9aa0ae', marginBottom: '16px' }}>
              {formatRelativeTime(selectedNews.createdAt)}
            </div>
            <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#d1d5db', whiteSpace: 'pre-wrap' }}>
              {selectedNews.content || 'Aucun détail supplémentaire.'}
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      <UpdateModal
        updateState={updateState}
        onDownload={() => api?.downloadUpdate()}
        onInstall={() => api?.installUpdate()}
        onClose={() => setUpdateState((p) => ({ ...p, visible: false }))}
      />

      <AccountModal
        open={accountModalOpen}
        accountsState={accountsState}
        onClose={() => setAccountModalOpen(false)}
        onLoginMicrosoft={async () => setAccountsState(await api.loginMicrosoft())}
        onAddCrack={async (u) => setAccountsState(await api.addCrackAccount(u))}
        onSelectAccount={async (id) => setAccountsState(await api.setActiveAccount(id))}
        onRemoveAccount={async (id) => setAccountsState(await api.removeAccount(id))}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={settings}
        onClose={() => setSettingsModalOpen(false)}
        onSave={async (newSettings) => setSettings(await api.saveSettings(newSettings))}
        onCheckUpdates={() => {
          setSettingsModalOpen(false);
          setUpdateState({ visible: true, status: 'checking', message: 'Vérification des mises à jour...' });
          api?.checkForUpdates();
        }}
      />

      <AdminModal
        open={adminModalOpen}
        adminStatus={adminStatus}
        launcherData={launcherData}
        onClose={() => setAdminModalOpen(false)}
        onVerifyAndSaveAdmin={async (payload) => {
          await api.verifyAndSaveAdmin(payload);
          setAdminStatus(await api.getAdminStatus());
        }}
        onLogoutAdmin={async () => {
          await api.logoutAdmin();
          setAdminStatus({ isAdmin: false });
        }}
        onPublishData={async (newData) => {
          const res = await api.publishLauncherData(newData);
          setLauncherData(res.data);
        }}
      />
    </div>
  );
}

const styles = {
  shell: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: '#0b0c10',
    color: '#f4f5f7'
  },
  topbar: {
    height: '46px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 14px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    backgroundColor: '#0d0e13',
    flexShrink: 0
  },
  topbarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  brandPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: 700,
    fontSize: '13.5px',
    letterSpacing: '-0.01em'
  },
  potatoDot: {
    fontSize: '16px'
  },
  brandName: {
    color: '#f4f5f7'
  },
  onlinePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '999px',
    padding: '4px 11px',
    fontSize: '12px',
    color: '#d1d5db'
  },
  statusDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    display: 'inline-block'
  },
  windowControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  winBtn: {
    width: '30px',
    height: '28px',
    borderRadius: '7px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#9aa0ae',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  winClose: {
    color: '#d1d5db'
  },
  body: {
    flex: 1,
    display: 'flex',
    minHeight: 0
  },
  sidebar: {
    width: '62px',
    backgroundColor: '#0e1015',
    borderRight: '1px solid rgba(255,255,255,0.06)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 0',
    flexShrink: 0
  },
  navTop: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  navBottom: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  navBtn: {
    width: '40px',
    height: '40px',
    borderRadius: '11px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#7c8292',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  navBtnActive: {
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    boxShadow: '0 4px 18px rgba(255,255,255,0.18)'
  },
  main: {
    flex: 1,
    padding: '18px 22px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minWidth: 0,
    overflowY: 'auto'
  },
  topGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 255px',
    gap: '16px',
    minHeight: '340px'
  },
  heroCard: {
    position: 'relative',
    backgroundColor: '#13151d',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '18px',
    padding: '20px 24px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    overflow: 'hidden'
  },
  heroGlow: {
    position: 'absolute',
    top: '-80px',
    right: '-60px',
    width: '320px',
    height: '320px',
    background: 'radial-gradient(circle, rgba(245,185,66,0.12) 0%, rgba(19,21,29,0) 70%)',
    pointerEvents: 'none'
  },
  heroTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    zIndex: 1
  },
  serverPills: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap'
  },
  serverPill: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    color: '#9aa0ae',
    borderRadius: '999px',
    padding: '5px 12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  serverPillActive: {
    backgroundColor: 'rgba(245, 185, 66, 0.16)',
    borderColor: 'rgba(245, 185, 66, 0.45)',
    color: '#f5b942'
  },
  accountPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '10px',
    padding: '5px 10px',
    color: '#f4f5f7',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0
  },
  miniAvatar: {
    width: '20px',
    height: '20px',
    borderRadius: '4px'
  },
  heroCenter: {
    zIndex: 1,
    margin: '16px 0'
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap'
  },
  heroTitle: {
    fontSize: '30px',
    fontWeight: 800,
    letterSpacing: '-0.02em',
    color: '#ffffff'
  },
  heroBadge: {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.05em',
    padding: '4px 9px',
    borderRadius: '7px',
    backgroundColor: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: '#e5e7eb'
  },
  heroSubtitle: {
    fontSize: '13.5px',
    color: '#9aa0ae',
    marginTop: '4px'
  },
  eventBanner: {
    marginTop: '16px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '12px',
    backgroundColor: 'rgba(245, 185, 66, 0.08)',
    border: '1px solid rgba(245, 185, 66, 0.25)',
    borderRadius: '12px',
    padding: '10px 16px',
    maxWidth: '420px'
  },
  eventIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'rgba(245, 185, 66, 0.14)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  eventLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#f5b942',
    letterSpacing: '0.06em'
  },
  eventText: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#f4f5f7',
    marginTop: '1px'
  },
  heroActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    zIndex: 1
  },
  playBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '12px',
    padding: '14px 30px',
    fontSize: '15px',
    fontWeight: 800,
    letterSpacing: '0.03em',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(255,255,255,0.14)'
  },
  launchStatus: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    minWidth: '200px'
  },
  launchStatusMain: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#f4f5f7'
  },
  launchStatusSub: {
    fontSize: '12px',
    color: '#656b7a'
  },
  miniProgressTrack: {
    width: '200px',
    height: '5px',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: '999px',
    overflow: 'hidden',
    marginTop: '3px'
  },
  miniProgressBar: {
    height: '100%',
    backgroundColor: '#f5b942',
    transition: 'width 0.2s ease'
  },
  accountCard: {
    backgroundColor: '#13151d',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '18px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  skinWrap: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  accountInfo: {
    textAlign: 'center',
    marginTop: '-4px'
  },
  accountName: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#f4f5f7'
  },
  accountType: {
    fontSize: '11.5px',
    color: '#9aa0ae',
    marginTop: '2px'
  },
  manageBtn: {
    width: '100%',
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: '10px'
  },
  serverInfoBox: {
    width: '100%',
    marginTop: '12px',
    paddingTop: '10px',
    borderTop: '1px solid rgba(255,255,255,0.07)'
  },
  serverInfoHeader: {
    fontSize: '11px',
    color: '#656b7a',
    marginBottom: '4px'
  },
  serverInfoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  serverInfoName: {
    fontSize: '12.5px',
    fontWeight: 600,
    color: '#d1d5db'
  },
  newsSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    flex: 1,
    minHeight: '190px'
  },
  newsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  newsHeading: {
    fontSize: '17px',
    fontWeight: 700,
    color: '#f4f5f7'
  },
  newsControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  smallGhostBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    color: '#d1d5db',
    borderRadius: '8px',
    padding: '6px 11px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  arrowBtn: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    color: '#f4f5f7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  newsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '14px',
    flex: 1
  },
  newsCard: {
    borderRadius: '14px',
    border: '1px solid rgba(255,255,255,0.08)',
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '155px',
    cursor: 'pointer',
    transition: 'transform 0.15s ease, border-color 0.15s ease'
  },
  newsCardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  newsTag: {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.06em',
    padding: '4px 8px',
    borderRadius: '6px',
    border: '1px solid'
  },
  newsCardBottom: {
    marginTop: 'auto'
  },
  newsTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#ffffff',
    marginBottom: '3px'
  },
  newsTime: {
    fontSize: '11.5px',
    color: '#9aa0ae'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    fontSize: '11.5px',
    color: '#656b7a',
    paddingTop: '2px'
  },
  serversPage: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    flex: 1
  },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pageTitle: { fontSize: '22px', fontWeight: 800 },
  pageSub: { fontSize: '13px', color: '#9aa0ae', marginTop: '3px' },
  serversGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
    gap: '14px'
  },
  serverCard: {
    backgroundColor: '#13151d',
    border: '1px solid',
    borderRadius: '14px',
    padding: '16px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  serverCardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  loaderBadge: {
    fontSize: '10.5px',
    fontWeight: 700,
    color: '#f5b942',
    backgroundColor: 'rgba(245,185,66,0.14)',
    padding: '3px 8px',
    borderRadius: '6px'
  },
  verText: { fontSize: '12px', color: '#9aa0ae', fontWeight: 600 },
  serverCardName: { fontSize: '16px', fontWeight: 700, color: '#f4f5f7', marginTop: '4px' },
  serverCardDesc: { fontSize: '12.5px', color: '#9aa0ae', flex: 1 },
  serverCardFoot: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '10px',
    borderTop: '1px solid rgba(255,255,255,0.06)'
  },
  ipText: { fontSize: '11.5px', color: '#656b7a' },
  selectChip: { fontSize: '12px', fontWeight: 600, color: '#ffffff' },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(6,7,10,0.78)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 85
  },
  newsModal: {
    width: '480px',
    maxWidth: '92vw',
    backgroundColor: '#14161e',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    padding: '24px'
  },
  closeIconBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: 'none',
    color: '#9aa0ae',
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  }
};

