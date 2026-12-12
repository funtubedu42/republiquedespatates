import React from 'react';
import { RefreshCw, CheckCircle2, Download, AlertTriangle, Sparkles } from 'lucide-react';

export default function UpdateModal({ updateState, onDownload, onInstall, onClose }) {
  if (!updateState || !updateState.visible) return null;

  const { status, version, progress, message } = updateState;

  return (
    <div style={styles.backdrop}>
      <div style={styles.modal}>
        <div style={styles.iconWrap}>
          {status === 'checking' && <RefreshCw size={26} color="#f5b942" className="animate-spin" />}
          {status === 'up-to-date' && <CheckCircle2 size={26} color="#22c55e" />}
          {status === 'available' && <Sparkles size={26} color="#f5b942" />}
          {status === 'downloading' && <Download size={26} color="#3b82f6" />}
          {status === 'downloaded' && <CheckCircle2 size={26} color="#22c55e" />}
          {status === 'error' && <AlertTriangle size={26} color="#ef4444" />}
        </div>

        <h3 style={styles.title}>
          {status === 'checking' && 'Vérification des mises à jour'}
          {status === 'up-to-date' && 'Launcher à jour'}
          {status === 'available' && `Mise à jour v${version} disponible`}
          {status === 'downloading' && 'Téléchargement en cours...'}
          {status === 'downloaded' && 'Mise à jour prête !'}
          {status === 'error' && 'Vérification impossible'}
        </h3>

        <p style={styles.subtitle}>{message}</p>

        {status === 'downloading' && (
          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressBar, width: `${progress || 0}%` }} />
          </div>
        )}

        <div style={styles.actions}>
          {status === 'available' && (
            <>
              <button style={styles.secondaryBtn} onClick={onClose}>
                Plus tard
              </button>
              <button style={styles.primaryBtn} onClick={onDownload}>
                Télécharger
              </button>
            </>
          )}

          {status === 'downloaded' && (
            <>
              <button style={styles.secondaryBtn} onClick={onClose}>
                À la fermeture
              </button>
              <button style={styles.primaryBtn} onClick={onInstall}>
                Redémarrer & Installer
              </button>
            </>
          )}

          {(status === 'up-to-date' || status === 'error') && (
            <button style={styles.primaryBtn} onClick={onClose}>
              Continuer
            </button>
          )}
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
    zIndex: 100
  },
  modal: {
    width: '390px',
    backgroundColor: '#151720',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '18px',
    padding: '28px 24px',
    textAlign: 'center',
    boxShadow: '0 24px 60px rgba(0,0,0,0.6)'
  },
  iconWrap: {
    width: '54px',
    height: '54px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px'
  },
  title: {
    fontSize: '17px',
    fontWeight: 700,
    color: '#f4f5f7',
    marginBottom: '6px'
  },
  subtitle: {
    fontSize: '13px',
    color: '#9aa0ae',
    lineHeight: 1.5,
    marginBottom: '18px'
  },
  progressTrack: {
    width: '100%',
    height: '6px',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: '999px',
    overflow: 'hidden',
    marginBottom: '18px'
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: '999px',
    transition: 'width 0.2s ease'
  },
  actions: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'center'
  },
  primaryBtn: {
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 18px',
    fontWeight: 700,
    fontSize: '13px',
    cursor: 'pointer'
  },
  secondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#d1d5db',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '10px',
    padding: '10px 16px',
    fontWeight: 600,
    fontSize: '13px',
    cursor: 'pointer'
  }
};

