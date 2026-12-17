/** Live browser network and cryptographic SHA-256 verification snapshot. */
export interface LiveNetworkProof {
    status: 'running' | 'verified';
    brokenUrl: string;
    brokenHttpStatus: string;
    liveUrl: string;
    liveHttpStatus: string;
    liveBytes: number;
    liveSha256: string;
}
/** Executes real browser fetch() probes comparing an unprefixed hardcoded path vs build-once resolution. */
export declare function runLiveBuildOnceProbe(realBasePath: string, hardcodedBrokenPath: string, fallbackAssetFile: string): Promise<LiveNetworkProof>;
