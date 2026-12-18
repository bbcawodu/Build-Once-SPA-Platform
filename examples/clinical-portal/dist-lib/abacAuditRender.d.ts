import type { AbacPolicyDecision } from './abacSimulator.ts';
/** Escapes HTML special characters for safe Clinical Portal template interpolation. */
export declare function escapeAbacHtml(raw: string): string;
/** Renders the plain-English executive scorecard summarizing passed ABAC boundary checks. */
export declare function renderAbacPmScorecard(suiteSummary: string, auditLog: ReadonlyArray<AbacPolicyDecision>): string;
/** Renders up to 7 structured live AWS IAM policy evaluation audit trace cards. */
export declare function renderAbacAuditTrace(auditLog: ReadonlyArray<AbacPolicyDecision>): string;
