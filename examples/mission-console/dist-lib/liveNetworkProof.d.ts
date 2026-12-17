/** Live browser network and Web Crypto SHA-256 verification snapshot for the mission console. */
export interface MissionNetworkProof {
    brokenUrl: string;
    brokenHttpStatus: string;
    liveHttpStatus: string;
    liveBytes: number;
    liveSha256: string;
}
/** Runs real browser fetch() probes comparing an unprefixed hardcoded path vs build-once resolution. */
export declare function runMissionNetworkProbe(realBasePath: string): Promise<MissionNetworkProof>;
