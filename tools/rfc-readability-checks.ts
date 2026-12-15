import ts from 'typescript';

const MAX_UNBROKEN_STATEMENTS = 7;
const MIN_STATEMENTS_FOR_SPAN_CHECK = 4;
const MAX_UNBROKEN_SPAN_LINES = 12;

function hasExportModifier(node: ts.Node): boolean {
  if (!ts.canHaveModifiers(node)) return false;

  return Boolean(ts.getModifiers(node)?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword));
}

function hasLeadingJsDoc(text: string, node: ts.Node): boolean {
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart());
  const last = ranges?.[ranges.length - 1];

  if (!last || last.kind !== ts.SyntaxKind.MultiLineCommentTrivia) return false;

  return text.slice(last.pos, last.end).startsWith('/**');
}

function isObjectLiteralConstInit(expr: ts.Expression | undefined): boolean {
  if (!expr) return false;

  let current: ts.Expression = expr;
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
    return isObjectLiteralConstInit(current.arguments[0]);
  }

  return false;
}

function hasBlankLineBetween(text: string, prevEnd: number, nextStart: number): boolean {
  return /\r?\n[ \t]*\r?\n/.test(text.slice(prevEnd, nextStart));
}

function isObjectContractStatement(stmt: ts.Statement): string | null {
  if (!hasExportModifier(stmt)) return null;
  if (ts.isInterfaceDeclaration(stmt)) return `interface ${stmt.name.text}`;
  if (ts.isTypeAliasDeclaration(stmt) && ts.isTypeLiteralNode(stmt.type)) return `type ${stmt.name.text}`;

  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && isObjectLiteralConstInit(decl.initializer)) {
        return `const ${decl.name.text}`;
      }
    }
  }

  return null;
}

function checkBlockDensity(
  block: ts.Block,
  sf: ts.SourceFile,
  text: string,
  rel: string,
  violations: string[],
): void {
  const stmts = block.statements;
  if (stmts.length < MIN_STATEMENTS_FOR_SPAN_CHECK) return;

  let runStart = 0;

  const flushRun = (runEnd: number): void => {
    const count = runEnd - runStart + 1;
    if (count < MIN_STATEMENTS_FOR_SPAN_CHECK) return;

    const first = stmts[runStart];
    const last = stmts[runEnd];
    if (!first || !last) return;

    const startLine = sf.getLineAndCharacterOfPosition(first.getStart(sf)).line + 1;
    const endLine = sf.getLineAndCharacterOfPosition(last.getEnd()).line + 1;
    const span = endLine - startLine + 1;

    if (count >= MAX_UNBROKEN_STATEMENTS || span >= MAX_UNBROKEN_SPAN_LINES) {
      violations.push(
        `${rel}:${startLine}: dense statement block (${count} statements / ${span} lines without blank line; RFC-001 §7.5)`,
      );
    }
  };

  for (let i = 1; i < stmts.length; i += 1) {
    const prev = stmts[i - 1];
    const curr = stmts[i];
    if (!prev || !curr) continue;

    if (hasBlankLineBetween(text, prev.getEnd(), curr.getStart(sf))) {
      flushRun(i - 1);
      runStart = i;
    }
  }

  flushRun(stmts.length - 1);
}

/**
 * Checks RFC-001 §7.5 semantic readability invariants on a non-test TypeScript module:
 * - Exported domain interfaces, object types, and object-literal constants carry JSDoc.
 * - Executable blocks separate distinct logical phases instead of forming dense walls.
 */
export function checkSemanticReadability(sf: ts.SourceFile, text: string, rel: string): string[] {
  const violations: string[] = [];

  for (const stmt of sf.statements) {
    const contractLabel = isObjectContractStatement(stmt);
    if (!contractLabel || hasLeadingJsDoc(text, stmt)) continue;

    const line = sf.getLineAndCharacterOfPosition(stmt.getStart(sf)).line + 1;
    violations.push(`${rel}:${line}: exported ${contractLabel} missing descriptive JSDoc (RFC-001 §7.5)`);
  }

  function visitBlocks(node: ts.Node): void {
    if (ts.isBlock(node)) checkBlockDensity(node, sf, text, rel, violations);
    ts.forEachChild(node, visitBlocks);
  }

  visitBlocks(sf);

  return violations;
}
