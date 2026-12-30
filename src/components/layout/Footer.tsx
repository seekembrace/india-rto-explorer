import { ExternalLink } from 'lucide-react';
import type { ManifestPayload } from '../../types';

export function Footer({ manifest }: { manifest: ManifestPayload | null }) {
  return (
    <footer className="site-footer" role="contentinfo">
      <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-secondary)' }}>
        Source · MoRTH Parivahan Analytics (VAHAN). Vahan Atlas is independent and unaffiliated with MoRTH, NIC or the Government of India.
      </p>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
        <a href="./sources.html">Sources, licences &amp; privacy</a>
        <a href="./sources.html#india-map">India map source &amp; date</a>
        <a href="https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan" target="_blank" rel="noreferrer">
          Parivahan Analytics <ExternalLink size={10} />
        </a>
        <a href="https://analytics.parivahan.gov.in/analytics/copyright" target="_blank" rel="noreferrer">
          Data Copyright Policy <ExternalLink size={10} />
        </a>
        <a href="https://github.com/seekembrace/india-rto-explorer" target="_blank" rel="noreferrer">
          Source Code <ExternalLink size={10} />
        </a>
        <a href="https://github.com/seekembrace/india-rto-explorer/issues/new" target="_blank" rel="noreferrer">
          Corrections &amp; rights requests <ExternalLink size={10} />
        </a>
        {manifest && (
          <span className="tabular" style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
            Schema v{manifest.schemaVersion} · {manifest.counts.rtosWithStats}/{manifest.counts.offices} offices with verified counts
          </span>
        )}
      </div>
    </footer>
  );
}
