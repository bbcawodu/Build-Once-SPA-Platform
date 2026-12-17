import type * as TsModule from 'typescript';
import { DEFAULT_LINT_CONFIG } from '../config/defaults.ts';
import type { ReadabilityConfig } from '../config/types.ts';

function hasExportModifier(ts: typeof TsModule, node: TsModule.Node): boolean {
  if (!ts.canHaveModifiers(node)) return false;

  return Boolean(
    ts.getModifiers(node)?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword),
  );
}

function hasLeadingJsDoc(
  ts: typeof TsModule,
  text: string,
  node: TsModule.Node,
): boolean {
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart());
  const last = ranges?.[ranges.length - 1];

  if (!last || last.kind !== ts.SyntaxKind.MultiLineCommentTrivia) return false;

  return text.slice(last.pos, last.end).startsWith('/**');
}

function isObjectLiteralConstInit(
  ts: typeof TsModule,
  expr: TsModule.Expression | undefined,
): boolean {
  if (!expr) return false;

  let current: TsModule.Expression = expr;
  while (
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isParenthesizedExpression(current)
  ) {
    current = current.expression;
  }

  if (ts.isObjectLiteralExpression(current)) return true;

  if (
    ts.isCallExpression(current) &&
    ts.isPropertyAccessExpression(current.expression) &&
    ts.isIdentifier(current.expression.expression) &&
    current.expression.expression.text === 'Object' &&
    current.expression.name.text === 'freeze' &&
    current.arguments[0] !== undefined
  ) {
    return isObjectLiteralConstInit(ts, current.arguments[0]);
  }

  return false;
}

function isObjectContractStatement(
  ts: typeof TsModule,
  stmt: TsModule.Statement,
): string | null {
  if (!hasExportModifier(ts, stmt)) return null;
  if (ts.isInterfaceDeclaration(stmt)) return `interface ${stmt.name.text}`;
  if (ts.isTypeAliasDeclaration(stmt) && ts.isTypeLiteralNode(stmt.type)) {
    return `type ${stmt.name.text}`;
  }

  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && isObjectLiteralConstInit(ts, decl.initializer)) {
        return `const ${decl.name.text}`;
      }
    }
  }

  return null;
}

function checkBlockDensity(
  block: TsModule.Block,
  sf: TsModule.SourceFile,
  text: string,
  rel: string,
  limits: {
    maxBlockStatements: number;
    minStatementsForSpanCheck: number;
    maxBlockLines: number;
  },
  violations: string[],
): void {
  const stmts = block.statements;
  if (stmts.length < limits.minStatementsForSpanCheck) return;

  let runStart = 0;

  const flushRun = (runEnd: number): void => {
    const count = runEnd - runStart + 1;
    if (count < limits.minStatementsForSpanCheck) return;

    const first = stmts[runStart];
    const last = stmts[runEnd];
    if (!first || !last) return;

    const startLine = sf.getLineAndCharacterOfPosition(first.getStart(sf)).line + 1;
    const endLine = sf.getLineAndCharacterOfPosition(last.getEnd()).line + 1;
    const span = endLine - startLine + 1;

    if (count >= limits.maxBlockStatements || span >= limits.maxBlockLines) {
      violations.push(
        `${rel}:${startLine}: dense statement block (${count} statements / ${span} lines without blank line; RFC-001 §7.5)`,
      );
    }
  };

  for (let i = 1; i < stmts.length; i += 1) {
    const prev = stmts[i - 1];
    const curr = stmts[i];
    if (!prev || !curr) continue;

    if (/\r?\n[ \t]*\r?\n/.test(text.slice(prev.getEnd(), curr.getStart(sf)))) {
      flushRun(i - 1);
      runStart = i;
    }
  }

  flushRun(stmts.length - 1);
}

/** Checks RFC-001 §7.5 semantic readability invariants on a non-test TypeScript module. */
export function checkSemanticReadability(
  ts: typeof TsModule,
  sf: TsModule.SourceFile,
  text: string,
  rel: string,
  config?: ReadabilityConfig,
): string[] {
  const defaults = DEFAULT_LINT_CONFIG.readability;
  const limits = {
    maxBlockStatements: config?.maxBlockStatements ?? defaults.maxBlockStatements,
    minStatementsForSpanCheck: config?.minStatementsForSpanCheck ?? defaults.minStatementsForSpanCheck,
    maxBlockLines: config?.maxBlockLines ?? defaults.maxBlockLines,
  };
  const requireJsDoc = config?.requireExportedJsDoc ?? defaults.requireExportedJsDoc;
  const violations: string[] = [];

  if (requireJsDoc) {
    for (const stmt of sf.statements) {
      const contractLabel = isObjectContractStatement(ts, stmt);
      if (!contractLabel || hasLeadingJsDoc(ts, text, stmt)) continue;

      const line = sf.getLineAndCharacterOfPosition(stmt.getStart(sf)).line + 1;
      violations.push(
        `${rel}:${line}: exported ${contractLabel} missing descriptive JSDoc (RFC-001 §7.5)`,
      );
    }
  }

  function visitBlocks(node: TsModule.Node): void {
    if (ts.isBlock(node)) checkBlockDensity(node, sf, text, rel, limits, violations);
    ts.forEachChild(node, visitBlocks);
  }

  visitBlocks(sf);

  return violations;
}
