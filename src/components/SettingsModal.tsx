import { useState } from 'react';
import { ExternalLink, Server, X } from 'lucide-react';
import type { DataStatus } from '../types';
import { formatDateTimeIST } from '../utils/format';

interface SettingsModalProps {
  status: DataStatus;
  onClose: () => void;
  onSaveProxy: (url: string) => void;
}

export function SettingsModal({ status, onClose, onSaveProxy }: SettingsModalProps) {
  const [proxyInput, setProxyInput] = useState(status.proxyUrl);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={18} style={{ color: 'var(--accent)' }} />
            <h2 id="settings-title" style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              Live Data &amp; Proxy Settings
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings" style={{ minWidth: 30, height: 30, padding: 0 }}>
            <X size={15} />
          </button>
        </div>

        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 0 }}>
          MoRTH’s <code>analytics.parivahan.gov.in</code> blocks direct browser CORS requests. By default this app loads the latest verified static JSON snapshot. To refresh live from Parivahan on every page load, deploy the included <code>worker/</code> Cloudflare Worker and paste its URL below.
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
            Save &amp; Refresh
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          <div><strong>Current mode:</strong> {status.label}</div>
          <div><strong>Last updated:</strong> {formatDateTimeIST(status.lastUpdated)}</div>
          {status.message && <div style={{ marginTop: 4 }}>{status.message}</div>}
          <div style={{ marginTop: 8, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a
              href="https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--accent-ink)', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none', fontWeight: 600 }}
            >
              Parivahan Analytics <ExternalLink size={11} />
            </a>
            <a
              href="https://analytics.parivahan.gov.in/analytics/copyright"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--accent-ink)', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none', fontWeight: 600 }}
            >
              Copyright Policy <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
