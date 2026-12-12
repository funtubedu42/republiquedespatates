import React, { useState } from 'react';
import { X, ShieldCheck, UserPlus, Trash2, Check } from 'lucide-react';

export default function AccountModal({
  open,
  accountsState,
  onClose,
  onLoginMicrosoft,
  onAddCrack,
  onSelectAccount,
  onRemoveAccount
}) {
  const [crackName, setCrackName] = useState('');
  const [loadingMs, setLoadingMs] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleMsLogin = async () => {
    setError('');
    setLoadingMs(true);
    try {
      await onLoginMicrosoft();
    } catch (err) {
      setError(err.message || 'Échec de la connexion Microsoft.');
    } finally {
      setLoadingMs(false);
    }
  };

  const handleCrackSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onAddCrack(crackName);
      setCrackName('');
    } catch (err) {
      setError(err.message || 'Pseudo invalide.');
    }
  };

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div>
            <h3 style={styles.title}>Gestion des comptes</h3>
            <p style={styles.subtitle}>Comptes officiels Microsoft et comptes crack (hors-ligne)</p>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={styles.section}>
          <div style={styles.sectionLabel}>Comptes enregistrés</div>
          {accountsState.accounts.length === 0 ? (
            <div style={styles.emptyBox}>Aucun compte ajouté pour le moment.</div>
          ) : (
            <div style={styles.accountList}>
              {accountsState.accounts.map((acc) => {
                const isActive = acc.id === accountsState.activeId;
                return (
                  <div
                    key={acc.id}
                    style={{
                      ...styles.accountItem,
                      borderColor: isActive ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.07)',
                      backgroundColor: isActive ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.02)'
                    }}
                    onClick={() => onSelectAccount(acc.id)}
                  >
                    <div style={styles.accountLeft}>
                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(acc.username)}/32`}
                        alt={acc.username}
                        style={styles.avatar}
                      />
                      <div>
                        <div style={styles.accName}>{acc.username}</div>
                        <div style={styles.accType}>
                          {acc.type === 'microsoft' ? 'Compte Premium (Microsoft)' : 'Compte Crack (Hors-ligne)'}
                        </div>
                      </div>
                    </div>
                    <div style={styles.accountRight}>
                      {isActive && (
                        <span style={styles.activeBadge}>
                          <Check size={13} /> Actif
                        </span>
                      )}
                      <button
                        style={styles.trashBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveAccount(acc.id);
                        }}
                        title="Supprimer ce compte"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={styles.divider} />

        <div style={styles.addGrid}>
          <div style={styles.addCard}>
            <div style={styles.addTitle}>
              <ShieldCheck size={16} color="#22c55e" /> Compte Officiel (Microsoft)
            </div>
            <p style={styles.addDesc}>Connecte-toi avec ton compte Mojang / Microsoft.</p>
            <button style={styles.msBtn} onClick={handleMsLogin} disabled={loadingMs}>
              {loadingMs ? 'Connexion en cours...' : 'Se connecter avec Microsoft'}
            </button>
          </div>

          <form style={styles.addCard} onSubmit={handleCrackSubmit}>
            <div style={styles.addTitle}>
              <UserPlus size={16} color="#f5b942" /> Compte Crack (Hors-ligne)
            </div>
            <p style={styles.addDesc}>Entre simplement un pseudo Minecraft (3 à 16 caractères).</p>
            <div style={styles.crackRow}>
              <input
                type="text"
                placeholder="Ex: PatateKing"
                value={crackName}
                onChange={(e) => setCrackName(e.target.value)}
                style={styles.input}
                maxLength={16}
              />
              <button type="submit" style={styles.crackBtn}>
                Ajouter
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(6, 7, 10, 0.78)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 90
  },
  modal: {
    width: '560px',
    maxWidth: '92vw',
    backgroundColor: '#14161e',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '18px',
    padding: '24px',
    boxShadow: '0 24px 60px rgba(0,0,0,0.65)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '18px'
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#f4f5f7'
  },
  subtitle: {
    fontSize: '12.5px',
    color: '#9aa0ae',
    marginTop: '3px'
  },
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
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    border: '1px solid rgba(239, 68, 68, 0.35)',
    color: '#fca5a5',
    fontSize: '12.5px',
    padding: '10px 12px',
    borderRadius: '10px',
    marginBottom: '14px'
  },
  section: {
    marginBottom: '16px'
  },
  sectionLabel: {
    fontSize: '11.5px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: '#656b7a',
    marginBottom: '8px'
  },
  emptyBox: {
    padding: '16px',
    textAlign: 'center',
    fontSize: '13px',
    color: '#9aa0ae',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: '10px',
    border: '1px dashed rgba(255,255,255,0.1)'
  },
  accountList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '190px',
    overflowY: 'auto'
  },
  accountItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    borderRadius: '12px',
    border: '1px solid',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  accountLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '6px',
    backgroundColor: '#1f2330'
  },
  accName: {
    fontSize: '13.5px',
    fontWeight: 600,
    color: '#f4f5f7'
  },
  accType: {
    fontSize: '11.5px',
    color: '#9aa0ae'
  },
  accountRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  activeBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#22c55e',
    backgroundColor: 'rgba(34,197,94,0.12)',
    padding: '4px 8px',
    borderRadius: '999px'
  },
  trashBtn: {
    background: 'transparent',
    border: 'none',
    color: '#9aa0ae',
    cursor: 'pointer',
    padding: '5px',
    borderRadius: '6px'
  },
  divider: {
    height: '1px',
    backgroundColor: 'rgba(255,255,255,0.08)',
    margin: '16px 0'
  },
  addGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  addCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '12px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '8px'
  },
  addTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    fontSize: '13px',
    fontWeight: 600,
    color: '#f4f5f7'
  },
  addDesc: {
    fontSize: '11.5px',
    color: '#9aa0ae',
    lineHeight: 1.4
  },
  msBtn: {
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '9px',
    padding: '9px 12px',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: '4px'
  },
  crackRow: {
    display: 'flex',
    gap: '6px',
    marginTop: '4px'
  },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#0e1015',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '8px',
    padding: '8px 10px',
    color: '#f4f5f7',
    fontSize: '12.5px',
    outline: 'none'
  },
  crackBtn: {
    backgroundColor: '#f5b942',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer'
  }
};

