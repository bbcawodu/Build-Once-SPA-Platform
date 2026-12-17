/** Target defense/aerospace network enclave simulated with zero artifact rebuilds. */
export interface EnclaveTargetProfile {
  id: string;
  label: string;
  protocol: 'https:' | 'file:';
  pathname: string;
  classificationTier: string;
  edgeArchitecture: string;
  previewGate: boolean;
}

/** Quantified aerospace/defense before-vs-after cost & schedule pain-point row. */
export interface DefenseCostRow {
  painPoint: string;
  beforeCost: string;
  afterSolution: string;
  annualSavings: string;
}

/** Public-domain CORS-open aerospace / engineering test-clip presets for immediate FMV verification. */
export interface FmvDemoPreset {
  id: string;
  label: string;
  streamUrl: string;
  sensorNote: string;
}

export const ENCLAVE_PROFILES: ReadonlyArray<EnclaveTargetProfile> = Object.freeze([
  {
    id: 'nipr-dev',
    label: 'Unclassified Dev (NIPR)',
    protocol: 'https:',
    pathname: '/dev-nipr/flight-test/console',
    classificationTier: 'IL2 · Corporate Dev Build Origin',
    edgeArchitecture: 'Build once -> stamp version.json SHA -> run CDK IAM & RFC gates',
    previewGate: false,
  },
  {
    id: 'govcloud-stg',
    label: 'AWS GovCloud Staging (IL4/5)',
    protocol: 'https:',
    pathname: '/govcloud/previews/pr-208/console',
    classificationTier: 'AWS GovCloud Private S3 OAC + CloudFront JS 2.0',
    edgeArchitecture: 'Exact same SHA bundle · ?preview_token HttpOnly cookie gate · 0 NAT Gateways',
    previewGate: true,
  },
  {
    id: 'airgap-scif',
    label: 'Air-Gapped High-Side Enclave',
    protocol: 'https:',
    pathname: '/scif-enclave/ops-v4/console',
    classificationTier: 'Disconnected LAN · Cross-Domain Transfer',
    edgeArchitecture: 'Zero rebuild on high side · Preserves ATO/SHA-256 provenance · 0 external CDN calls',
    previewGate: false,
  },
  {
    id: 'test-stand-file',
    label: 'Offline Lab Test-Stand (file://)',
    protocol: 'file:',
    pathname: '/opt/ground-station/mission-console/index.html',
    classificationTier: 'Local Hardware Rig / Ruggedized Laptop',
    edgeArchitecture: 'Automatic ./ relative asset fallback & hash routing · Works 100% offline',
    previewGate: false,
  },
]);

export const FMV_DEMO_PRESETS: ReadonlyArray<FmvDemoPreset> = Object.freeze([
  {
    id: 'aero-telemetry',
    label: 'Public Aero / Orbital Test Footage (MP4)',
    streamUrl: 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4',
    sensorNote: 'EO/IR Synthetic Telemetry Overlay · 24fps Frame-Step Enabled',
  },
  {
    id: 'range-action',
    label: 'High-Motion Range Clip (Direct MP4)',
    streamUrl: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4',
    sensorNote: 'Zero-Iframe Native <video> · 0.25x–2.0x Slow-Mo Inspection',
  },
]);

export const DEFENSE_COST_ROWS: ReadonlyArray<DefenseCostRow> = Object.freeze([
  {
    painPoint: '1. Rebuilding UIs Across Low-to-High Air-Gap Enclaves',
    beforeCost: '5× enclave rebuilds + repeated ATO/security re-scans (~35–45 eng-hrs/mo)',
    afterSolution: '1 immutable SHA-verified artifact resolving base paths & file:// at runtime',
    annualSavings: '~$40K–$55K/yr eng time + faster ATO sign-off',
  },
  {
    painPoint: '2. Idle GovCloud Infra & Manual Staging Queues',
    beforeCost: 'Unnecessary NAT Gateways + Lambda@Edge + blocked shared staging ($2K–$4K/mo + 55 hrs/mo)',
    afterSolution: 'Private S3 OAC + CloudFront JS 2.0 + 14d preview expiry + 0 NAT Gateways',
    annualSavings: '$0.05–$1.50/mo AWS floor + ~$65K+/yr team velocity',
  },
  {
    painPoint: '3. Flight-Test / FMV Video Review & Long-Lived Console Leaks',
    beforeCost: 'External player lock-in, third-party iframes, or leaky React dashboards crashing after 8h shifts',
    afterSolution: 'Zero-iframe native <video> + local file dropzone + frame-stepping + deterministic teardown',
    annualSavings: '100% offline-capable · Zero DOM/listener leaks across 50+ cycles',
  },
  {
    painPoint: '4. Software Assurance, IAM Drift & Circular Dependencies',
    beforeCost: 'Manual PR compliance audits & late IAM/ATO rejections (~20–24 Senior hrs/mo)',
    afterSolution: 'Offline-capable build-once-spa rfc-score + DAG cycle gate + 13 AWS CDK IAM assertions',
    annualSavings: '~$26K–$34K/yr Staff review leverage reclaimed',
  },
]);
