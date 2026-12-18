import { DELIVERY_EVENTS, createGitHubAppTokenProvider } from '../tracker/index.ts';
import type { DeliveryEvent } from '../tracker/index.ts';
import { getCsvFlag, getOptionalFlag, parseRepoSlug } from './flagUtils.ts';
import { createGovFailure, createGovSuccess } from './responses.ts';
import type { GovernanceCliEvent, GovernanceCliResponse } from './types.ts';

function isDeliveryEvent(value: string): value is DeliveryEvent {
  return (DELIVERY_EVENTS as readonly string[]).includes(value);
}

function parseIssueNumbers(rawList: readonly string[] | undefined): number[] | null {
  if (!rawList || rawList.length === 0) return [];

  const parsed: number[] = [];
  for (const item of rawList) {
    if (!/^\d+$/.test(item)) return null;
    const num = Number(item);
    if (!Number.isSafeInteger(num) || num <= 0) return null;
    parsed.push(num);
  }

  return parsed;
}

/** Handles `build-once-gov ticket-delivery` for deterministic 5-state issue lifecycle transitions. */
export async function handleTicketDelivery(
  event: GovernanceCliEvent,
): Promise<GovernanceCliResponse> {
  const eventFlag = getOptionalFlag(event.flags, 'event');
  if (!eventFlag || !isDeliveryEvent(eventFlag)) {
    return createGovFailure(
      'Invalid Delivery Event',
      `ticket-delivery requires --event <${DELIVERY_EVENTS.join('|')}>.`,
      400,
    );
  }

  const repoSlug = getOptionalFlag(event.flags, 'repo');
  if (!repoSlug) {
    return createGovFailure(
      'Missing Required Flag',
      'ticket-delivery requires --repo <owner/repo>.',
      400,
    );
  }

  const parsedRepo = parseRepoSlug(repoSlug);
  if (!parsedRepo) {
    return createGovFailure('Invalid Repo', `Expected owner/repo, received "${repoSlug}".`, 400);
  }

  const issues = parseIssueNumbers(getCsvFlag(event.flags, 'issues'));
  if (issues === null) {
    return createGovFailure(
      'Invalid Issues Flag',
      '--issues must be a comma-separated list of positive integers (e.g. --issues 12,18).',
      400,
    );
  }

  const sourceText = getOptionalFlag(event.flags, 'text');
  if (issues.length === 0 && !sourceText) {
    return createGovFailure(
      'Missing Required Flag',
      'ticket-delivery requires --issues <1,2> or --text <body-or-commit-message>.',
      400,
    );
  }

  const rootDir = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const loaded = await event.services.loadGovernanceConfig(
    rootDir,
    getOptionalFlag(event.flags, 'config'),
  );
  const cfg = loaded.config.ticketSync;

  const apiBaseUrl = getOptionalFlag(event.flags, 'api-base-url') ?? cfg.apiBaseUrl;
  const explicitToken = getOptionalFlag(event.flags, 'token');
  const appId = getOptionalFlag(event.flags, 'app-id') ?? event.services.resolveEnv('GOV_APP_ID');
  const appPrivateKey = event.services.resolveEnv('GOV_APP_PRIVATE_KEY');

  const getToken =
    !explicitToken && appId && appPrivateKey
      ? createGitHubAppTokenProvider({ appId, privateKeyPem: appPrivateKey, apiBaseUrl, timeoutMs: cfg.timeoutMs })
      : undefined;
  const token = getToken
    ? undefined
    : (explicitToken ??
      event.services.resolveEnv('SYNC_TOKEN') ??
      event.services.resolveEnv('GITHUB_TOKEN'));

  const report = await event.services.applyDeliveryTransitionToGithub({
    owner: parsedRepo.owner,
    repo: parsedRepo.repo,
    event: eventFlag,
    issues,
    sourceText,
    commitSha: getOptionalFlag(event.flags, 'sha'),
    runUrl: getOptionalFlag(event.flags, 'run-url'),
    liveUrl: getOptionalFlag(event.flags, 'live-url'),
    packageSpec: getOptionalFlag(event.flags, 'package'),
    failureReason: getOptionalFlag(event.flags, 'reason'),
    dryRun: Boolean(event.flags['dry-run']),
    token,
    getToken,
    apiBaseUrl,
    graphqlUrl: cfg.graphqlUrl,
    timeoutMs: cfg.timeoutMs,
  });

  return createGovSuccess(
    `Applied "${eventFlag}" transition to ${report.results.length} issue(s) in ${report.repo}`,
    report,
  );
}
