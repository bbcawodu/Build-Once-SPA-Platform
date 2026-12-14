import path from 'node:path';
import { executePublishPlan } from './publishExecutor.ts';
import { buildPublishPlan } from './publishPlanner.ts';
import { createRegistryConfig, renderNpmrc } from './registryConfig.ts';
import type { CommandRunner, FetchLike } from './types.ts';

export interface PublishCliResponse {
  readonly ok: boolean;
  readonly rawText?: string;
  readonly data?: unknown;
  readonly message?: string;
}

function parseFlags(argv: ReadonlyArray<string>): Record<string, string | boolean> {
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i] ?? '';
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      flags[key] = next;
      i += 1;
    } else {
      flags[key] = true;
    }
  }
  return flags;
}

function getStringFlag(flags: Record<string, string | boolean>, key: string): string | undefined {
  const val = flags[key];
  return typeof val === 'string' ? val : undefined;
}

export async function dispatchPublishCliCommand(
  argv: ReadonlyArray<string>,
  context: { cwd?: string; fetchImpl?: FetchLike; runner?: CommandRunner } = {},
): Promise<PublishCliResponse> {
  const command = argv[0] || 'help';
  const flags = parseFlags(argv.slice(1));
  const cwd = context.cwd ?? process.cwd();

  const registryOpts = {
    registryUrl: getStringFlag(flags, 'registry'),
    scope: getStringFlag(flags, 'scope'),
    tag: getStringFlag(flags, 'tag'),
    authTokenEnv: getStringFlag(flags, 'auth-token-env'),
    access: (getStringFlag(flags, 'access') === 'restricted' ? 'restricted' : 'public') as
      | 'public'
      | 'restricted',
    provenance: Boolean(flags['provenance']),
  };

  if (command === 'render-npmrc') {
    const cfg = createRegistryConfig(registryOpts);
    return { ok: true, rawText: renderNpmrc(cfg) };
  }

  if (command === 'plan' || command === 'publish') {
    const packagesDir = path.resolve(cwd, getStringFlag(flags, 'packages-dir') || '.');
    const skipRegistryCheck = Boolean(flags['skip-registry-check']);
    const plan = await buildPublishPlan({
      ...registryOpts,
      packagesDir,
      skipRegistryCheck,
      fetchImpl: context.fetchImpl,
    });

    if (command === 'plan') {
      return { ok: plan.ok, data: plan };
    }

    const report = await executePublishPlan(plan, {
      dryRun: Boolean(flags['dry-run']),
      runner: context.runner,
    });
    return { ok: report.ok, data: report };
  }

  return {
    ok: command === 'help' || command === '--help',
    rawText: [
      'Usage: build-once-spa-publish <command> [options]',
      '',
      'Commands:',
      '  plan          Discover, topologically sort, validate, and diff packages against an injected npm registry',
      '  publish       Execute an idempotent topological npm publish against an injected npm registry',
      '  render-npmrc  Emit a scoped .npmrc referencing an injectable registry URL & token env variable',
      '',
      'Options:',
      '  --packages-dir <dir>     Package root or multi-package directory (default: .)',
      '  --registry <url>         Injectable npm registry URL (or NPM_REGISTRY_URL)',
      '  --scope <@scope>         Optional npm scope routing (e.g. @openclient)',
      '  --tag <dist-tag>         npm dist-tag (default: latest)',
      '  --access <mode>          public | restricted (default: public)',
      '  --auth-token-env <NAME>  Env var holding registry token (default: NPM_TOKEN)',
      '  --dry-run                Run npm publish --dry-run',
      '  --skip-registry-check    Plan without querying remote registry metadata',
    ].join('\n'),
  };
}
