import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Save } from 'lucide-react';

export default function SettingsModal({ open, settings, onSave, onCheckUpdates, onClose }) {
  const [form, setForm] = useState(settings || {});
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings, open]);

  if (!open) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    await onSave(form);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div>
            <h3 style={styles.title}>Paramètres du Launcher</h3>
            <p style={styles.subtitle}>Configuration Java, mémoire RAM et mises à jour</p>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={styles.form}>
          <div style={styles.row2}>
            <div style={styles.field}>
              <label style={styles.label}>RAM Minimum</label>
              <select
                value={form.minRam || '2G'}
                onChange={(e) => setForm({ ...form, minRam: e.target.value })}
                style={styles.input}
              >
                <option value="1G">1 Go</option>
                <option value="2G">2 Go</option>
                <option value="4G">4 Go</option>
              </select>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>RAM Maximum</label>
              <select
                value={form.maxRam || '4G'}
                onChange={(e) => setForm({ ...form, maxRam: e.target.value })}
                style={styles.input}
              >
                <option value="2G">2 Go</option>
                <option value="4G">4 Go</option>
                <option value="6G">6 Go</option>
                <option value="8G">8 Go</option>
                <option value="12G">12 Go</option>
              </select>
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Dossier du jeu (.republique-des-patates)</label>
            <input
              type="text"
              value={form.gameDir || ''}
              onChange={(e) => setForm({ ...form, gameDir: e.target.value })}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Chemin Java personnalisé (optionnel)</label>
            <input
              type="text"
              placeholder="Laisser vide pour détection automatique"
              value={form.javaPath || ''}
              onChange={(e) => setForm({ ...form, javaPath: e.target.value })}
              style={styles.input}
            />
          </div>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={!!form.closeOnLaunch}
              onChange={(e) => setForm({ ...form, closeOnLaunch: e.target.checked })}
            />
            <span>Réduire le launcher quand Minecraft démarre</span>
          </label>

          <div style={styles.footer}>
            <button type="button" style={styles.updateBtn} onClick={onCheckUpdates}>
              <RefreshCw size={14} /> Vérifier les mises à jour
            </button>

            <button type="submit" style={styles.saveBtn}>
              <Save size={14} /> {savedToast ? 'Enregistré !' : 'Enregistrer'}
            </button>
          </div>
        </form>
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
    width: '500px',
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
  title: { fontSize: '18px', fontWeight: 700, color: '#f4f5f7' },
  subtitle: { fontSize: '12.5px', color: '#9aa0ae', marginTop: '3px' },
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
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', fontWeight: 600, color: '#9aa0ae' },
  input: {
    backgroundColor: '#0e1015',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '9px',
    padding: '9px 11px',
    color: '#f4f5f7',
    fontSize: '13px',
    outline: 'none'
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    fontSize: '13px',
    color: '#d1d5db',
    cursor: 'pointer'
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '8px',
    paddingTop: '14px',
    borderTop: '1px solid rgba(255,255,255,0.08)'
  },
  updateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#e5e7eb',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '9px',
    padding: '9px 14px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  saveBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    backgroundColor: '#ffffff',
    color: '#0b0c10',
    border: 'none',
    borderRadius: '9px',
    padding: '9px 18px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer'
  }
};

