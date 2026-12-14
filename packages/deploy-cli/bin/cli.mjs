#!/usr/bin/env node
let cliModule;
try {
  cliModule = await import('../dist/index.js');
} catch {
  cliModule = await import('../src/index.ts');
}

const {
  buildDeployPlan,
  checkRepoQualityContract,
  executeDeployPlan,
  renderPrPreviewComment,
  stampVersionManifest,
  verifyLiveDeployment,
} = cliModule;

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return flags;
}

function requireFlag(flags, key) {
  const val = flags[key];
  if (typeof val !== 'string' || !val.trim()) {
    throw new Error(`Missing required flag --${key}`);
  }
  return val.trim();
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);

  if (!command || command === '--help' || command === 'help') {
    console.log(`build-once-spa <command> [options]

Commands:
  stamp          --dist <dir> --sha <sha> --ref <ref> [--release-id <id>] [--app-name <name>]
  plan           --mode <preview|release> --dist <dir> --bucket <name> [--pr <num>] [--release-id <id>] [--distribution-id <id>] [--site-url <url>]
  deploy         (same flags as plan; executes AWS CLI steps unless --dry-run is set)
  verify         --url <url> [--expected-sha <sha>] [--deep-link <path>] [--preview-token <token>] [--browser] [--browser-engine <auto|playwright|chrome>] [--expect-selector <css>] [--expect-text <text>]
  pr-comment     --preview-url <url> --manifest-url <url> --sha <sha> [--retention-days <n>] [--verified]
  check-quality  [--root <repoDir>]`);
    return;
  }

  if (command === 'stamp') {
    const result = await stampVersionManifest(requireFlag(flags, 'dist'), {
      commitSha: requireFlag(flags, 'sha'),
      ref: requireFlag(flags, 'ref'),
      releaseId: typeof flags['release-id'] === 'string' ? flags['release-id'] : undefined,
      appName: typeof flags['app-name'] === 'string' ? flags['app-name'] : undefined,
    });
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (command === 'plan' || command === 'deploy') {
    const mode = requireFlag(flags, 'mode');
    if (mode !== 'preview' && mode !== 'release') {
      throw new Error('--mode must be "preview" or "release".');
    }
    const plan = buildDeployPlan({
      mode,
      distDir: requireFlag(flags, 'dist'),
      bucketName: requireFlag(flags, 'bucket'),
      prNumber: typeof flags.pr === 'string' ? Number(flags.pr) : undefined,
      releaseId: typeof flags['release-id'] === 'string' ? flags['release-id'] : undefined,
      distributionId:
        typeof flags['distribution-id'] === 'string'
          ? flags['distribution-id']
          : undefined,
      siteUrl: typeof flags['site-url'] === 'string' ? flags['site-url'] : undefined,
      previewPrefix:
        typeof flags['preview-prefix'] === 'string'
          ? flags['preview-prefix']
          : undefined,
      releasePrefix:
        typeof flags['release-prefix'] === 'string'
          ? flags['release-prefix']
          : undefined,
    });

    if (command === 'plan' || flags['dry-run']) {
      console.log(JSON.stringify(plan, null, 2));
      return;
    }

    executeDeployPlan(plan);
    return;
  }

  if (command === 'verify') {
    const browserSmoke = flags.browser
      ? {
          engine:
            typeof flags['browser-engine'] === 'string'
              ? flags['browser-engine']
              : 'auto',
          expectSelector:
            typeof flags['expect-selector'] === 'string'
              ? flags['expect-selector']
              : undefined,
          expectText:
            typeof flags['expect-text'] === 'string'
              ? flags['expect-text']
              : undefined,
        }
      : undefined;

    const report = await verifyLiveDeployment({
      url: requireFlag(flags, 'url'),
      expectedSha:
        typeof flags['expected-sha'] === 'string' ? flags['expected-sha'] : undefined,
      deepLinkPath:
        typeof flags['deep-link'] === 'string' ? flags['deep-link'] : undefined,
      previewToken:
        typeof flags['preview-token'] === 'string' ? flags['preview-token'] : undefined,
      browserSmoke,
    });
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'pr-comment') {
    const markdown = renderPrPreviewComment({
      previewUrl: requireFlag(flags, 'preview-url'),
      manifestUrl: requireFlag(flags, 'manifest-url'),
      commitSha: requireFlag(flags, 'sha'),
      retentionDays:
        typeof flags['retention-days'] === 'string'
          ? Number(flags['retention-days'])
          : undefined,
      verified: flags.verified === true ? true : undefined,
    });
    console.log(markdown);
    return;
  }

  if (command === 'check-quality') {
    const root = typeof flags.root === 'string' ? flags.root : process.cwd();
    const result = await checkRepoQualityContract(root);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) {
      process.exitCode = 1;
    }
    return;
  }

  throw new Error(`Unknown command "${command}". Run with --help for usage.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
