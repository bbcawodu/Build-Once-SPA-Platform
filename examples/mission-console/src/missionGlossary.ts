import { MISSION_ICONS } from './missionInteractions.ts';

/** Formal expansion and plain-English explanation for a defense/cloud domain term. */
export interface MissionGlossaryTerm {
  term: string;
  formalExpansion: string;
  plainLanguage: string;
}

/** Authoritative defense, GovCloud, and flight-test terminology paired with plain-English meanings. */
export const MISSION_GLOSSARY_TERMS: ReadonlyArray<MissionGlossaryTerm> = Object.freeze([
  {
    term: 'NIPR',
    formalExpansion: 'Non-classified Internet Protocol Router Network',
    plainLanguage: 'Standard unclassified development and corporate network where teams write and compile code first.',
  },
  {
    term: 'GovCloud IL4 / IL5',
    formalExpansion: 'AWS GovCloud Impact Level 4 / 5',
    plainLanguage: 'Isolated US-sovereign AWS cloud regions cleared for Controlled Unclassified Information (CUI) and national-security workloads.',
  },
  {
    term: 'SCIF (Air-Gapped High-Side)',
    formalExpansion: 'Sensitive Compartmented Information Facility',
    plainLanguage: 'Physically disconnected secure network with zero internet access — software arrives via reviewed file transfer and cannot call external CDNs.',
  },
  {
    term: 'ATO & SHA-256 Provenance',
    formalExpansion: 'Authority to Operate & Cryptographic Digest Verification',
    plainLanguage: 'Formal security approval to run software on a classified network. Rebuilding code changes its SHA-256 fingerprint and forces costly re-approval.',
  },
  {
    term: 'Build-Once SPA',
    formalExpansion: 'Runtime Base-Path Single-Page Application',
    plainLanguage: 'A web app compiled once whose asset URLs adapt automatically at runtime, so the exact same approved bundle runs at /, /previews/pr-208/, /scif-enclave/, or local file://.',
  },
  {
    term: 'FMV',
    formalExpansion: 'Full-Motion Video',
    plainLanguage: 'Continuous aircraft or sensor video streams reviewed frame-by-frame alongside synchronized flight telemetry.',
  },
  {
    term: 'EO / IR & FLIR',
    formalExpansion: 'Electro-Optical / Infrared & Forward-Looking Infrared',
    plainLanguage: 'Daylight optical camera feeds (EO) and heat-signature thermal camera feeds (IR / FLIR) mounted on aircraft gimbals.',
  },
  {
    term: 'S3 OAC',
    formalExpansion: 'Amazon S3 Origin Access Control',
    plainLanguage: 'Locks an S3 storage bucket completely private so only your signed CloudFront CDN can read files — never exposed to the public internet.',
  },
  {
    term: 'NAT Gateway',
    formalExpansion: 'Network Address Translation Gateway',
    plainLanguage: 'A fixed-cost AWS VPC router (~$32–$45/mo per availability zone before traffic) that static S3/CloudFront sites avoid completely.',
  },
  {
    term: 'Zero-Egress / Zero-Iframe',
    formalExpansion: 'Self-Contained Offline Browser Execution',
    plainLanguage: 'The console plays local video files directly inside the browser with zero third-party embeds, zero cloud uploads, and zero outbound requests.',
  },
]);

function esc(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Renders a compact collapsible formal + plain-English glossary panel for cold readers. */
export function renderMissionGlossaryHtml(): string {
  return `
    <details class="glossary-panel" aria-label="Terminology and Plain-English Reference">
      <summary class="glossary-summary">
        <span><strong>Terminology &amp; Plain-English Reference</strong> — Formal expansions &amp; clear meanings for ${MISSION_GLOSSARY_TERMS.length} defense, GovCloud &amp; flight-test terms</span>
        <span class="badge-chip" style="display:inline-flex;align-items:center;gap:0.35rem;"><span>Click to Expand</span>${MISSION_ICONS['chevronDown']}</span>
      </summary>
      <div class="glossary-grid">
        ${MISSION_GLOSSARY_TERMS.map(
          (item) => `<div class="glossary-card">
            <div class="glossary-term"><strong>${esc(item.term)}</strong> <span class="glossary-formal">— ${esc(item.formalExpansion)}</span></div>
            <div class="glossary-plain">${esc(item.plainLanguage)}</div>
          </div>`,
        ).join('')}
      </div>
    </details>
  `;
}
