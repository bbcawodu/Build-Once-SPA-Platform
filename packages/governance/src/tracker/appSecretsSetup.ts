import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createGitHubAppJwt } from './githubAppAuth.ts';

/** Target scope for uploading a GitHub Actions secret via `gh secret set`. */
export interface SecretTarget {
  readonly scope: 'org' | 'repo';
  readonly target: string;
  readonly secretName: string;
  readonly visibility?: 'all' | 'private' | 'selected';
}

/** Injectable executor that writes a single secret value to GitHub Actions via stdin. */
export type GitHubSecretSetter = (target: SecretTarget, value: string) => void;

/** Parameterized options for provisioning GitHub App secrets across orgs and repos. */
export interface SetupGitHubAppSecretsOptions {
  readonly appId: string;
  readonly pemPath?: string;
  readonly pemSearchDir?: string;
  readonly orgs?: readonly string[];
  readonly repos?: readonly string[];
  readonly visibility?: 'all' | 'private' | 'selected';
  readonly appIdSecretName?: string;
  readonly privateKeySecretName?: string;
  readonly dryRun?: boolean;
  readonly setSecret?: GitHubSecretSetter;
}

/** Structured summary returned after validating and provisioning GitHub App secrets. */
export interface SetupGitHubAppSecretsResult {
  readonly ok: boolean;
  readonly dryRun: boolean;
  readonly appId: string;
  readonly pemPath: string;
  readonly targets: readonly SecretTarget[];
}

/** Finds the newest `.pem` file in a directory (defaulting to `~/Downloads`). */
export function findLatestPemFile(searchDir = path.join(os.homedir(), 'Downloads')): string | null {
  if (!fs.existsSync(searchDir)) return null;

  const candidates = fs
    .readdirSync(searchDir)
    .filter((name) => name.toLowerCase().endsWith('.pem'))
    .map((name) => {
      const fullPath = path.join(searchDir, name);
      return { fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  return candidates[0]?.fullPath ?? null;
}

/** Default `gh secret set` writer passing secret bytes via stdin (never CLI argv). */
export function defaultGhSecretSetter(target: SecretTarget, value: string): void {
  const args =
    target.scope === 'org'
      ? ['secret', 'set', target.secretName, '--org', target.target, '--visibility', target.visibility ?? 'all']
      : ['secret', 'set', target.secretName, '--repo', target.target];

  const proc = spawnSync('gh', args, { input: value, encoding: 'utf8' });
  if (proc.status !== 0) {
    throw new Error(`gh ${args.join(' ')} failed: ${(proc.stderr || proc.stdout || '').trim()}`);
  }
}

/**
 * Cryptographically validates a GitHub App ID + PEM private key and uploads both
 * secrets across the requested GitHub organizations and repositories.
 */
export function setupGitHubAppSecrets(
  options: SetupGitHubAppSecretsOptions,
): SetupGitHubAppSecretsResult {
  const appId = options.appId.trim();
  if (!appId) throw new Error('GitHub App ID (--app-id) is required.');

  const orgs = (options.orgs ?? []).map((s) => s.trim()).filter(Boolean);
  const repos = (options.repos ?? []).map((s) => s.trim()).filter(Boolean);
  if (orgs.length === 0 && repos.length === 0) {
    throw new Error('Provide at least one target via --orgs <org,...> or --repos <owner/repo,...>.');
  }

  const resolvedPemPath = options.pemPath?.trim()
    ? path.resolve(options.pemPath.trim())
    : findLatestPemFile(options.pemSearchDir);
  if (!resolvedPemPath || !fs.existsSync(resolvedPemPath)) {
    throw new Error('No .pem private key file found. Pass --pem <path-to-key.pem>.');
  }

  const pemContent = fs.readFileSync(resolvedPemPath, 'utf8');
  createGitHubAppJwt(appId, pemContent);

  const appIdSecret = options.appIdSecretName?.trim() || 'GOV_APP_ID';
  const keySecret = options.privateKeySecretName?.trim() || 'GOV_APP_PRIVATE_KEY';
  const visibility = options.visibility ?? 'all';
  const targets: SecretTarget[] = [];

  for (const org of orgs) {
    targets.push({ scope: 'org', target: org, secretName: appIdSecret, visibility });
    targets.push({ scope: 'org', target: org, secretName: keySecret, visibility });
  }

  for (const repo of repos) {
    targets.push({ scope: 'repo', target: repo, secretName: appIdSecret });
    targets.push({ scope: 'repo', target: repo, secretName: keySecret });
  }

  const dryRun = Boolean(options.dryRun);
  if (!dryRun) {
    const setter = options.setSecret ?? defaultGhSecretSetter;
    for (const item of targets) {
      setter(item, item.secretName === appIdSecret ? appId : pemContent);
    }
  }

  return { ok: true, dryRun, appId, pemPath: resolvedPemPath, targets };
}
