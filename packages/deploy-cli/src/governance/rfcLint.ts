import fs from 'node:fs';
import path from 'node:path';
import type * as TsModule from 'typescript';
import { checkSemanticReadability } from './readabilityChecks.ts';

const SKIP_DIRS = new Set([
  'node_modules', 'dist', 'dist-lib', 'dist-legacy', 'dist-packages',
  'dist-workbench', '.git', 'cdk.out', 'coverage',
]);

const ALLOWED_CAST_FILES = new Set([
  'domUtils.ts', 'getSafeRuntimeGlobal.ts', 'playwrightRunner.ts',
  'registry.ts', 'SbcResponsiveImage.ts', 'loadMediaController.ts',
  'pwaManager.ts', 'seoMetadataManager.ts', 'createReactiveStore.ts',
  'automationBridge.ts', 'lgSystemUiBridge.ts', 'oemNetworkListener.ts',
  'ttsEngine.ts', 'getScreenSize.ts', 'deviceAPI.ts', 'exitAppCallback.ts',
  'vizio/index.ts', 'createDrmController.ts', 'httpClient.ts',
]);

/** Input configuration for running the RFC-001 TypeScript AST governance linter. */
export interface RfcLintOptions {
  readonly rootDir: string;
  readonly noFrameworks?: boolean;
}

/** Structured RFC-001 AST lint summary emitted by the CLI and programmatic API. */
export interface RfcLintReport {
  readonly ok: boolean;
  readonly filesScanned: number;
  readonly violations: readonly string[];
}

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;

    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTsFiles(full, out);
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) out.push(full);
  }

  return out;
}

function isAllowedCastFile(relPath: string): boolean {
  const norm = relPath.replace(/\\/g, '/');
  const base = path.basename(norm);

  return ALLOWED_CAST_FILES.has(base) || ALLOWED_CAST_FILES.has(norm.split('/').slice(-2).join('/'));
}

function lintSingleFile(
  ts: typeof TsModule,
  filePath: string,
  rootDir: string,
  noFrameworks: boolean,
): string[] {
  const rel = path.relative(rootDir, filePath).replace(/\\/g, '/');
  const text = fs.readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];

  if (/@ts-(?:ignore|expect-error|nocheck)\b/.test(text)) {
    violations.push(`${rel}: forbidden ts suppression directive`);
  }

  const inPlatform = rel.includes('/platform/') || rel.startsWith('platform/');
  const inSelectors = rel.includes('/selectors/') || rel.includes('/store/');
  const inControllers = rel.includes('/controllers/') || rel.startsWith('controllers/');
  const isTest = rel.includes('__tests__') || rel.startsWith('tests/') || rel.includes('.test.');
  const allowCast = isAllowedCastFile(rel);

  function visit(node: TsModule.Node): void {
    const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      violations.push(`${rel}:${line}: explicit any keyword is forbidden (RFC-001)`);
    }

    if (
      ts.isAsExpression(node) &&
      ts.isAsExpression(node.expression) &&
      node.expression.type.kind === ts.SyntaxKind.UnknownKeyword &&
      !allowCast
    ) {
      violations.push(`${rel}:${line}: double cast \`as unknown as\` outside quarantined boundary`);
    }

    if (
      noFrameworks &&
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      /^(react|vue)(\/|$)/.test(node.moduleSpecifier.text)
    ) {
      violations.push(`${rel}:${line}: forbidden framework import "${node.moduleSpecifier.text}"`);
    }

    if (
      !inPlatform &&
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'navigator' &&
      node.name.text === 'userAgent'
    ) {
      violations.push(`${rel}:${line}: navigator.userAgent access outside platform/ (RFC-001 §4.1)`);
    }

    if (
      !inSelectors &&
      ts.isPropertyAccessExpression(node) &&
      ts.isCallExpression(node.expression) &&
      ts.isPropertyAccessExpression(node.expression.expression) &&
      node.expression.expression.name.text === 'getState' &&
      /store/i.test(node.expression.expression.expression.getText(sf))
    ) {
      violations.push(`${rel}:${line}: direct store.getState().* read outside selectors/ (RFC-001 §7.3)`);
    }

    if (
      !isTest &&
      ts.isCatchClause(node) &&
      node.block.statements.length === 0 &&
      !/\/\/|\/\*/.test(text.slice(node.block.getStart(sf), node.block.getEnd()))
    ) {
      violations.push(`${rel}:${line}: silent empty catch block is forbidden in prod code (RFC-001 §8.2)`);
    }

    if (
      !isTest &&
      inControllers &&
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'process' &&
      node.name.text === 'env'
    ) {
      violations.push(`${rel}:${line}: direct process.env access inside controllers/ (RFC-001 §6.6)`);
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);

  if (!isTest) {
    violations.push(...checkSemanticReadability(ts, sf, text, rel));
  }

  return violations;
}

/** Runs the zero-escape-hatch RFC-001 TypeScript AST linter across a target directory. */
export async function runRfcLint(options: RfcLintOptions): Promise<RfcLintReport> {
  const rootDir = path.resolve(options.rootDir);
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    throw new Error(`Lint root directory does not exist: ${rootDir}`);
  }

  const tsMod = (await import('typescript')).default;
  const files = collectTsFiles(rootDir);
  const noFrameworks = Boolean(options.noFrameworks);
  const violations = files.flatMap((file) => lintSingleFile(tsMod, file, rootDir, noFrameworks));

  return {
    ok: violations.length === 0,
    filesScanned: files.length,
    violations,
  };
}
