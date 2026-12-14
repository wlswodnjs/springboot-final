import ts from 'typescript';

export function isImport(node) {
  return ts.isImportDeclaration(node) || ts.isImportEqualsDeclaration(node);
}

export function isType(node) {
  return ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node);
}

export function unwrap(expression) {
  while (
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isParenthesizedExpression(expression) ||
    ts.isTypeAssertionExpression(expression)
  ) {
    expression = expression.expression;
  }

  return expression;
}

export function isObject(node) {
  return (
    ts.isVariableStatement(node) &&
    !!(node.declarationList.flags & (ts.NodeFlags.Const | ts.NodeFlags.Let)) &&
    !(node.declarationList.flags & ts.NodeFlags.Using) &&
    node.declarationList.declarations.every(
      (d) =>
        ts.isIdentifier(d.name) &&
        d.initializer &&
        ts.isObjectLiteralExpression(unwrap(d.initializer)),
    )
  );
}

export function canLiftObject(node) {
  return (
    isObject(node) &&
    node.declarationList.declarations.every((d) => independent(d.initializer))
  );
}

// Only move data whose initialization does not read a binding or run user code.
// A method body runs later, but a computed key runs at declaration time.
function independent(value) {
  const node = unwrap(value);

  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.every(independent);
  }
  if (ts.isObjectLiteralExpression(node)) {
    return node.properties.every(
      (p) =>
        p.name &&
        !ts.isComputedPropertyName(p.name) &&
        (ts.isMethodDeclaration(p) ||
          ts.isGetAccessorDeclaration(p) ||
          ts.isSetAccessorDeclaration(p) ||
          (ts.isPropertyAssignment(p) && independent(p.initializer))),
    );
  }

  return (
    ts.isLiteralExpression(node) ||
    ts.isArrowFunction(node) ||
    ts.isFunctionExpression(node) ||
    (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) ||
    [
      ts.SyntaxKind.TrueKeyword,
      ts.SyntaxKind.FalseKeyword,
      ts.SyntaxKind.NullKeyword,
    ].includes(node.kind)
  );
}

export function trailingEnd(text, position) {
  return ts.getTrailingCommentRanges(text, position)?.at(-1)?.end ?? position;
}

// Stable partitions of the module only. Keep prologues, module side-effect
// order, leading documentation, and end-of-line comments with their owners.
export function declarationsFirst(source, text) {
  const imports = [];
  const types = [];
  const objects = [];
  const body = [];
  let prologue = true;
  let reexport = false;
  let cursor = 0;

  for (const node of source.statements) {
    if (
      prologue &&
      ts.isExpressionStatement(node) &&
      ts.isStringLiteral(node.expression)
    ) {
      cursor = trailingEnd(text, node.end);
      continue;
    }

    prologue = false;

    if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      reexport = true;
    }
    if (ts.isImportDeclaration(node)) {
      if (reexport) {
        return text;
      }

      imports.push(node);
    } else if (isType(node)) {
      types.push(node);
    } else if (
      isObject(node) &&
      (body.every(ts.isFunctionDeclaration) || canLiftObject(node))
    ) {
      objects.push(node);
    } else {
      body.push(node);
    }
  }

  const order = [...imports, ...types, ...objects, ...body];

  if (order.every((node, i) => !i || node.pos > order[i - 1].pos)) {
    return text;
  }
  // Preserve file-level directives such as shebangs, license banners and ts-check.
  if (!cursor) {
    cursor =
      text.match(
        /^(?:#![^\n]*\n|\/\/\/[^\n]*\n|\/\/\s*@ts-(?:no)?check[^\n]*\n|\/\*![\s\S]*?\*\/\s*\n)*/,
      )?.[0].length ?? 0;
  }

  const prefix = text.slice(0, cursor);
  const chunks = new Map();

  for (const node of source.statements) {
    if (node.end <= cursor) {
      continue;
    }

    const end = trailingEnd(text, node.end);
    // A relocated declaration can end up directly before an expression
    // beginning with ( or [. Guard the boundary even in semicolon-free input.
    const terminator =
      ts.isVariableStatement(node) && text[node.end - 1] !== ';' ? ';' : '';
    chunks.set(
      node,
      (
        text.slice(cursor, node.end) +
        terminator +
        text.slice(node.end, end)
      ).trim(),
    );
    cursor = end;
  }

  return (
    prefix +
    '\n' +
    order.map((node) => chunks.get(node)).join('\n') +
    text.slice(cursor)
  );
}
