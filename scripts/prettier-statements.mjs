import ts from 'typescript';
import { parsers as js } from 'prettier/plugins/babel';
import { parsers as typed } from 'prettier/plugins/typescript';
import {
  declarationsFirst,
  isImport,
  isObject,
  isType,
  trailingEnd,
  unwrap,
} from './prettier-declarations.mjs';

export const options = {
  requireControlBraces: {
    type: 'boolean',
    category: 'JavaScript',
    default: false,
    description:
      'Wrap branches and loops in braces, preserving else-if chains.',
  },
  groupStatements: {
    type: 'boolean',
    category: 'JavaScript',
    default: false,
    description:
      'Separate imports and use blank lines at statement group boundaries.',
  },
  separateFunctions: {
    type: 'boolean',
    category: 'JavaScript',
    default: false,
    description:
      'Leave one blank line between consecutive function definitions.',
  },
  declarationsFirst: {
    type: 'boolean',
    category: 'JavaScript',
    default: false,
    description:
      'Group module imports, types, interfaces and independent objects at the top.',
  },
};
export const parsers = {
  babel: { ...js.babel, preprocess: preprocessStatements },
  typescript: { ...typed.typescript, preprocess: preprocessStatements },
};

function editTree(source, text, collect) {
  const edits = [];

  function visit(node) {
    collect(node, edits);
    ts.forEachChild(node, visit);
  }

  visit(source);
  let cursor = 0;
  const parts = [];

  for (const [start, end, replacement] of edits.sort((a, b) => a[0] - b[0])) {
    parts.push(text.slice(cursor, start), replacement);
    cursor = end;
  }

  return parts.join('') + text.slice(cursor);
}

function braceBodies(node, edits) {
  function surround(body) {
    if (!ts.isBlock(body)) {
      edits.push([body.pos, body.pos, ' {'], [body.end, body.end, ' }']);
    }
  }
  if (ts.isIfStatement(node)) {
    surround(node.thenStatement);

    if (node.elseStatement && !ts.isIfStatement(node.elseStatement)) {
      surround(node.elseStatement);
    }
  } else if (ts.isIterationStatement(node, false)) {
    surround(node.statement);
  }
}

function functionValue(value) {
  if (!value) {
    return false;
  }

  const expression = unwrap(value);
  return ts.isArrowFunction(expression) || ts.isFunctionExpression(expression);
}

function definesFunction(node) {
  if (
    ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isGetAccessorDeclaration(node) ||
    ts.isSetAccessorDeclaration(node)
  ) {
    return !!node.body;
  }
  if (ts.isVariableStatement(node)) {
    return node.declarationList.declarations.some((d) =>
      functionValue(d.initializer),
    );
  }
  if (ts.isPropertyAssignment(node) || ts.isPropertyDeclaration(node)) {
    return functionValue(node.initializer);
  }

  return ts.isExportAssignment(node) && functionValue(node.expression);
}

function group(node, header) {
  if (isImport(node)) {
    return 'import';
  }
  if (header && isType(node)) {
    return 'type';
  }
  if (header && isObject(node)) {
    return 'object';
  }
  if (
    ts.isIfStatement(node) ||
    ts.isSwitchStatement(node) ||
    ts.isIterationStatement(node, false) ||
    ts.isFunctionDeclaration(node) ||
    ts.isTryStatement(node)
  ) {
    return 'block';
  }
  if (definesFunction(node)) {
    return 'block';
  }

  return 'ordinary';
}

// Member positions include the preceding comma in object literals. Start
// after the separator and any trailing comment, before the next JSDoc.
function groupStatements(source, text, options) {
  return editTree(source, text, (node, edits) => {
    const top = ts.isSourceFile(node);
    const list = ts.isObjectLiteralExpression(node)
      ? node.properties
      : ts.isClassLike(node)
        ? node.members
        : node.statements;

    if (!list?.length) {
      return;
    }

    const groupSiblings = options.groupStatements && list === node.statements;
    let header = top;
    let previous;

    for (let i = 0; i < list.length; i++) {
      const next = list[i];
      const current = groupSiblings ? group(next, header) : undefined;

      if (current === 'import') {
        header = top;
      } else if (current === 'block' || current === 'ordinary') {
        header = false;
      }

      const boundary = previous !== current;
      previous = current;

      if (i === 0) {
        continue;
      }

      const betweenFunctions =
        options.separateFunctions &&
        definesFunction(list[i - 1]) &&
        definesFunction(next);

      if (!groupSiblings && !betweenFunctions) {
        continue;
      }

      const start = trailingEnd(text, next.pos);
      const gap = text.slice(start, next.getStart(source));
      const whitespace = gap.match(/^\s*/)[0];
      const replacement = boundary || betweenFunctions ? '\n\n' : '\n';

      if (whitespace !== replacement) {
        edits.push([start, start + whitespace.length, replacement]);
      }
    }
  });
}

function preprocessStatements(text, options) {
  const kind =
    options.parser === 'typescript' && !options.filepath?.endsWith('.tsx')
      ? ts.ScriptKind.TS
      : ts.ScriptKind.TSX;

  const parse = () =>
    ts.createSourceFile(
      options.filepath || 'input.tsx',
      text,
      ts.ScriptTarget.Latest,
      false,
      kind,
    );

  let source = parse();

  if (source.parseDiagnostics.length) {
    return text;
  }
  if (options.declarationsFirst) {
    const sorted = declarationsFirst(source, text);

    if (sorted !== text) {
      const original = text;
      text = sorted;
      const reordered = parse();

      if (
        reordered.parseDiagnostics.length ||
        reordered.statements.length !== source.statements.length
      ) {
        text = original;
      } else {
        source = reordered;
      }
    }
  }
  if (options.requireControlBraces) {
    const braced = editTree(source, text, braceBodies);

    if (braced !== text) {
      text = braced;
      source = parse();
    }
  }

  return options.groupStatements || options.separateFunctions
    ? groupStatements(source, text, options)
    : text;
}
