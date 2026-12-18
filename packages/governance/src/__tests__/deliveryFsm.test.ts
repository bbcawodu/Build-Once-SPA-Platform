import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DELIVERY_EVENTS,
  DELIVERY_LABEL_SPECS,
  DELIVERY_STATES,
  applyDeliveryTransitionToGithub,
  computeDeliveryTransition,
  dispatchGovernanceCli,
  extractDeliveryIssueNumbers,
  resolveCurrentDeliveryState,
} from '../index.ts';
import type { ApplyDeliveryTransitionOptions, TrackerFetchLike } from '../index.ts';

describe('deterministic 5-state ticket delivery lifecycle FSM', () => {
  describe('DELIVERY_STATES and DELIVERY_LABEL_SPECS', () => {
    it('should define all 5 canonical delivery states with matching GitHub label specs', () => {
      assert.deepEqual(DELIVERY_STATES, [
        'delivery:in-progress',
        'delivery:merged-pending-prod',
        'delivery:verification-failed',
        'delivery:remediating',
        'delivery:live-verified',
      ]);
      assert.equal(DELIVERY_EVENTS.length, 5);

      for (const state of DELIVERY_STATES) {
        const spec = DELIVERY_LABEL_SPECS[state];
        assert.equal(spec.name, state);
        assert.match(spec.color, /^[0-9a-f]{6}$/i);
        assert.ok(spec.description.length > 10);
      }
    });
  });

  describe('computeDeliveryTransition pure state machine', () => {
    it('should transition to delivery:in-progress on pr-opened from initial state', () => {
      const plan = computeDeliveryTransition({ event: 'pr-opened' });

      assert.equal(plan.nextState, 'delivery:in-progress');
      assert.equal(plan.labelToAdd, 'delivery:in-progress');
      assert.equal(plan.labelsToRemove.length, 4);
      assert.equal(plan.labelsToRemove.includes('delivery:in-progress'), false);
      assert.equal(plan.reopenIssue, false);
      assert.equal(plan.closeIssue, false);
      assert.equal(plan.commentBody, undefined);
    });

    it('should auto-enter delivery:remediating when pr-opened fires on a verification-failed issue', () => {
      const plan = computeDeliveryTransition({
        currentState: 'delivery:verification-failed',
        event: 'pr-opened',
      });

      assert.equal(plan.previousState, 'delivery:verification-failed');
      assert.equal(plan.nextState, 'delivery:remediating');
      assert.ok(plan.labelsToRemove.includes('delivery:verification-failed'));
      assert.equal(plan.labelsToRemove.includes('delivery:remediating'), false);
    });

    it('should transition to delivery:remediating on fix-pr-opened and delivery:merged-pending-prod on pr-merged', () => {
      const remediating = computeDeliveryTransition({
        currentState: 'delivery:in-progress',
        event: 'fix-pr-opened',
      });
      assert.equal(remediating.nextState, 'delivery:remediating');

      const pendingProd = computeDeliveryTransition({
        currentState: 'delivery:remediating',
        event: 'pr-merged',
      });
      assert.equal(pendingProd.nextState, 'delivery:merged-pending-prod');
      assert.ok(pendingProd.labelsToRemove.includes('delivery:remediating'));
      assert.equal(pendingProd.reopenIssue, false);
      assert.equal(pendingProd.closeIssue, false);
    });

    it('should reopen a closed issue and post failure diagnostics on verification-failed', () => {
      const plan = computeDeliveryTransition({
        currentState: 'delivery:merged-pending-prod',
        event: 'verification-failed',
        issueWasClosed: true,
        commitSha: 'deadbeef1234',
        runUrl: 'https://github.com/org/repo/actions/runs/999',
        liveUrl: 'https://org.github.io/repo/',
        failureReason: 'version.json SHA mismatch after 12 attempts',
      });

      assert.equal(plan.nextState, 'delivery:verification-failed');
      assert.equal(plan.reopenIssue, true);
      assert.equal(plan.closeIssue, false);
      assert.ok(plan.commentBody);
      assert.match(plan.commentBody, /deadbeef1234/);
      assert.match(plan.commentBody, /actions\/runs\/999/);
      assert.match(plan.commentBody, /SHA mismatch after 12 attempts/);
    });

    it('should support canary regression from delivery:live-verified back to delivery:verification-failed', () => {
      const plan = computeDeliveryTransition({
        currentState: 'delivery:live-verified',
        event: 'verification-failed',
        issueWasClosed: true,
        commitSha: 'cafe1234',
        packageSpec: '@build-once-spa/deploy-cli@0.1.5',
        failureReason: 'Canary browser smoke detected 404 chunk',
      });

      assert.equal(plan.nextState, 'delivery:verification-failed');
      assert.equal(plan.reopenIssue, true);
      assert.ok(plan.labelsToRemove.includes('delivery:live-verified'));
      assert.ok(plan.commentBody);
      assert.match(plan.commentBody, /@build-once-spa\/deploy-cli@0\.1\.5/);
    });

    it('should close an open issue and post audit proof on live-verified', () => {
      const plan = computeDeliveryTransition({
        currentState: 'delivery:merged-pending-prod',
        event: 'live-verified',
        issueWasClosed: false,
        commitSha: 'abcdef123456',
        liveUrl: 'https://build-once-spa.github.io/Build-Once-SPA-Platform/',
        runUrl: 'https://github.com/build-once-spa/Build-Once-SPA-Platform/actions/runs/42',
      });

      assert.equal(plan.nextState, 'delivery:live-verified');
      assert.equal(plan.closeIssue, true);
      assert.equal(plan.reopenIssue, false);
      assert.equal(plan.labelsToRemove.length, 4);
      assert.ok(plan.commentBody);
      assert.match(plan.commentBody, /abcdef123456/);
      assert.match(plan.commentBody, /Build-Once-SPA-Platform/);
      assert.match(plan.commentBody, /actions\/runs\/42/);
    });
  });

  describe('issue parsing helpers', () => {
    it('should extract deduplicated ascending issue numbers from closing and ref keywords', () => {
      const nums = extractDeliveryIssueNumbers('Closes #42, Fixes #7, Refs #42, resolves #19');
      assert.deepEqual(nums, [7, 19, 42]);
    });

    it('should resolve the active delivery state from issue labels', () => {
      assert.equal(
        resolveCurrentDeliveryState(['enhancement', 'delivery:merged-pending-prod']),
        'delivery:merged-pending-prod',
      );
      assert.equal(resolveCurrentDeliveryState(['bug', 'priority:high']), undefined);
    });
  });

  describe('applyDeliveryTransitionToGithub REST adapter', () => {
    it('should ensure label, strip conflicting delivery labels, reopen issue, and post comment', async () => {
      const calls: Array<{ url: string; method: string; body?: unknown }> = [];
      const mockFetch: TrackerFetchLike = async (url, init) => {
        const method = init?.method ?? 'GET';
        const body = init?.body ? (JSON.parse(init.body) as unknown) : undefined;
        calls.push({ url, method, body });

        if (method === 'GET' && url.endsWith('/issues/15')) {
          return {
            ok: true,
            status: 200,
            async text() {
              return JSON.stringify({
                state: 'closed',
                labels: [{ name: 'delivery:live-verified' }, { name: 'bug' }],
              });
            },
          };
        }
        if (method === 'POST' && url.endsWith('/labels')) {
          return { ok: false, status: 422, async text() { return '{}'; } };
        }
        return { ok: true, status: 200, async text() { return '{}'; } };
      };

      const report = await applyDeliveryTransitionToGithub({
        owner: 'build-once-spa',
        repo: 'Build-Once-SPA-Platform',
        event: 'verification-failed',
        sourceText: 'Closes #15',
        commitSha: '11223344',
        runUrl: 'https://github.com/build-once-spa/Build-Once-SPA-Platform/actions/runs/5',
        failureReason: 'Live smoke failed',
        token: 'test-tok',
        fetchImpl: mockFetch,
      });

      assert.equal(report.ok, true);
      assert.equal(report.results.length, 1);
      assert.equal(report.results[0]?.mutated, true);
      assert.equal(report.results[0]?.plan.reopenIssue, true);
      assert.ok(calls.some((c) => c.method === 'DELETE' && c.url.includes('delivery%3Alive-verified')));
      assert.ok(
        calls.some(
          (c) =>
            c.method === 'POST' &&
            c.url.endsWith('/issues/15/labels') &&
            JSON.stringify(c.body).includes('delivery:verification-failed'),
        ),
      );
      assert.ok(
        calls.some(
          (c) =>
            c.method === 'PATCH' &&
            c.url.endsWith('/issues/15') &&
            JSON.stringify(c.body) === JSON.stringify({ state: 'open' }),
        ),
      );
      assert.ok(calls.some((c) => c.method === 'POST' && c.url.endsWith('/issues/15/comments')));
    });

    it('should plan without mutating GitHub when dryRun is true', async () => {
      const methods: string[] = [];
      const mockFetch: TrackerFetchLike = async (_url, init) => {
        methods.push(init?.method ?? 'GET');
        return {
          ok: true,
          status: 200,
          async text() {
            return JSON.stringify({ state: 'open', labels: ['delivery:merged-pending-prod'] });
          },
        };
      };

      const report = await applyDeliveryTransitionToGithub({
        owner: 'org',
        repo: 'app',
        event: 'live-verified',
        issues: [8],
        dryRun: true,
        fetchImpl: mockFetch,
      });

      assert.equal(report.dryRun, true);
      assert.equal(report.results[0]?.mutated, false);
      assert.equal(report.results[0]?.plan.closeIssue, true);
      assert.deepEqual(methods, ['GET']);
    });
  });

  describe('ticket-delivery CLI command', () => {
    it('should forward parsed CLI flags to applyDeliveryTransitionToGithub', async () => {
      let captured: ApplyDeliveryTransitionOptions | undefined;

      const res = await dispatchGovernanceCli(
        [
          'ticket-delivery',
          '--event',
          'live-verified',
          '--repo',
          'build-once-spa/Build-Once-SPA-Platform',
          '--issues',
          '12,18',
          '--sha',
          'abc12345',
          '--live-url',
          'https://build-once-spa.github.io/Build-Once-SPA-Platform/',
          '--run-url',
          'https://github.com/build-once-spa/Build-Once-SPA-Platform/actions/runs/7',
          '--dry-run',
        ],
        {
          serviceOverrides: {
            async applyDeliveryTransitionToGithub(opts) {
              captured = opts;
              return {
                ok: true,
                repo: `${opts.owner}/${opts.repo}`,
                event: opts.event,
                dryRun: Boolean(opts.dryRun),
                results: [],
              };
            },
          },
        },
      );

      assert.equal(res.ok, true);
      assert.equal(res.statusCode, 200);
      assert.ok(captured);
      assert.equal(captured.owner, 'build-once-spa');
      assert.equal(captured.repo, 'Build-Once-SPA-Platform');
      assert.equal(captured.event, 'live-verified');
      assert.deepEqual(captured.issues, [12, 18]);
      assert.equal(captured.commitSha, 'abc12345');
      assert.equal(captured.dryRun, true);
    });

    it('should return 400 on missing or invalid --event, --repo, or --issues flags', async () => {
      const badEvent = await dispatchGovernanceCli([
        'ticket-delivery',
        '--event',
        'unknown-event',
        '--repo',
        'org/repo',
        '--issues',
        '1',
      ]);
      assert.equal(badEvent.statusCode, 400);

      const badRepo = await dispatchGovernanceCli([
        'ticket-delivery',
        '--event',
        'pr-merged',
        '--repo',
        'invalid-slug',
        '--issues',
        '1',
      ]);
      assert.equal(badRepo.statusCode, 400);

      const badIssues = await dispatchGovernanceCli([
        'ticket-delivery',
        '--event',
        'pr-merged',
        '--repo',
        'org/repo',
        '--issues',
        'abc',
      ]);
      assert.equal(badIssues.statusCode, 400);

      const missingIssues = await dispatchGovernanceCli([
        'ticket-delivery',
        '--event',
        'pr-merged',
        '--repo',
        'org/repo',
      ]);
      assert.equal(missingIssues.statusCode, 400);
    });
  });
});
