import { useEffect, useState } from 'react';
import { ExternalLink, Server, X } from 'lucide-react';
import type { DataStatus, ManifestPayload } from '../types';
import { formatDateTimeIST } from '../utils/format';

interface SettingsModalProps {
  status: DataStatus;
  manifest: ManifestPayload | null;
  onClose: () => void;
  onSaveProxy: (url: string) => void;
}

export function SettingsModal({ status, manifest, onClose, onSaveProxy }: SettingsModalProps) {
  const [proxyInput, setProxyInput] = useState(status.proxyUrl);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={18} style={{ color: 'var(--accent)' }} />
            <h2 id="settings-title" style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
              Data Source &amp; Proxy Settings
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings" style={{ minWidth: 32, height: 32, padding: 0 }}>
            <X size={15} />
          </button>
        </div>

        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 0 }}>
          MoRTH&apos;s <code>analytics.parivahan.gov.in</code> blocks direct browser CORS requests. By default this site displays the latest validated stored dataset. Configuring a Cloudflare Worker proxy enables on-demand refreshes for individual states and RTOs without falsely marking national aggregates as live.
        </p>

        <label htmlFor="proxy-url-input" style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
          Cloudflare Worker Proxy URL (optional)
        </label>
        <input
          id="proxy-url-input"
          type="url"
          className="search-input"
          style={{ padding: '0 12px', marginBottom: 10 }}
          placeholder="https://india-rto-explorer-proxy.yourname.workers.dev"
          value={proxyInput}
          onChange={(e) => setProxyInput(e.target.value)}
        />

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginBottom: 16 }}>
          {proxyInput && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setProxyInput('');
                onSaveProxy('');
                onClose();
              }}
            >
              Use Snapshot Only
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }}
            onClick={() => {
              onSaveProxy(proxyInput);
              onClose();
            }}
          >
            Save &amp; Check Proxy
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>
          <div><strong>Data status:</strong> {status.label}</div>
          <div><strong>Proxy connectivity:</strong> {status.proxyUrl ? (status.proxyReachable ? 'Reachable' : 'Not reachable') : 'Not configured'}</div>
          <div><strong>National dataset timestamp:</strong> {formatDateTimeIST(manifest?.timestamps.national || status.nationalUpdated)}</div>
          {status.message && <div style={{ marginTop: 4 }}>{status.message}</div>}
          <div style={{ marginTop: 8, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a href="https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan" target="_blank" rel="noreferrer" className="text-link">
              Parivahan Analytics <ExternalLink size={11} />
            </a>
            <a href="https://analytics.parivahan.gov.in/analytics/copyright" target="_blank" rel="noreferrer" className="text-link">
              Copyright Policy <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
