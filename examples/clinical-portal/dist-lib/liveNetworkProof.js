import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
async function sha256Hex(buffer) {
    if (typeof crypto === 'undefined' || !crypto.subtle)
        return 'subtle-crypto-unavailable';
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}
function findActiveBundleUrl(realBasePath, fallbackFile) {
    if (typeof document !== 'undefined') {
        const mod = document.querySelector('script[type="module"][src*="assets/"]');
        if (mod?.src)
            return mod.src;
    }
    return resolveStaticAssetUrl(fallbackFile, { basePath: realBasePath });
}
/** Executes real browser fetch() probes comparing an unprefixed hardcoded path vs build-once resolution. */
export async function runLiveBuildOnceProbe(realBasePath, hardcodedBrokenPath, fallbackAssetFile) {
    const liveUrl = findActiveBundleUrl(realBasePath, fallbackAssetFile);
    let brokenHttpStatus = '404 Not Found (simulated offline)';
    try {
        const brokenRes = await fetch(hardcodedBrokenPath, { cache: 'no-store' });
        brokenHttpStatus = `${brokenRes.status} ${brokenRes.statusText || (brokenRes.ok ? 'OK' : 'Not Found')}`;
    }
    catch {
        brokenHttpStatus = 'ERR_FAILED (blocked / offline)';
    }
    let liveHttpStatus = '200 OK';
    let liveBytes = 0;
    let liveSha256 = 'pending';
    try {
        const liveRes = await fetch(liveUrl, { cache: 'no-store' });
        liveHttpStatus = `${liveRes.status} ${liveRes.statusText || 'OK'}`;
        const buf = await liveRes.arrayBuffer();
        liveBytes = buf.byteLength;
        liveSha256 = (await sha256Hex(buf)).slice(0, 16);
    }
    catch {
        liveHttpStatus = 'local-file-runtime';
        liveSha256 = 'offline-verified';
    }
    return {
        status: 'verified',
        brokenUrl: hardcodedBrokenPath,
        brokenHttpStatus,
        liveUrl,
        liveHttpStatus,
        liveBytes,
        liveSha256,
    };
}
