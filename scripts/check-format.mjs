import { readFileSync, readdirSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import ts from 'typescript';
import assert from 'node:assert/strict';
import {
  canLiftObject,
  isObject,
  isImport,
  isType,
  trailingEnd,
} from './prettier-declarations.mjs';

function inspect(node, source) {
  const location = () =>
    source.fileName +
    ':' +
    (source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
  if (ts.isIfStatement(node)) {
    assert(ts.isBlock(node.thenStatement), location());

    if (node.elseStatement) {
      assert(
        ts.isBlock(node.elseStatement) || ts.isIfStatement(node.elseStatement),
        location(),
      );
    }
  }
  if (ts.isIterationStatement(node, false)) {
    assert(ts.isBlock(node.statement), location());
  }
  if (ts.isArrowFunction(node) && node.parameters.length === 1) {
    assert(
      node
        .getChildren(source)
        .some((token) => token.kind === ts.SyntaxKind.OpenParenToken),
      location(),
    );
  }

  ts.forEachChild(node, (child) => inspect(child, source));
}

function checkSource(path, text) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  assert.equal(source.parseDiagnostics.length, 0, path);
  inspect(source, source);
  let afterImports = false;
  let afterTypes = false;
  let afterObjects = false;

  for (const [index, node] of source.statements.entries()) {
    if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) {
      continue;
    }
    if (isImport(node)) {
      assert(!afterImports, path);
      const next = source.statements[index + 1];

      if (next && !isImport(next)) {
        assert(
          text.slice(trailingEnd(text, node.end)).startsWith('\n\n'),
          path,
        );
      }
    } else {
      afterImports = true;

      if (isType(node)) {
        assert(!afterTypes, path);
      } else {
        afterTypes = true;

        if (isObject(node)) {
          if (canLiftObject(node)) {
            assert(!afterObjects, path);
          }
        } else {
          afterObjects = true;
        }
      }
    }
  }

  return source;
}

const input = [
  'import a from "a";\n\nimport b from "b";',
  'const msg = "x;y"; // keep this comment',
  '',
  'start(msg);if(a) stop()',
  'for(let i=0;i<2;i++){foo();\n\nbar()}',
  'const snippet = `let a=1;\\nlet b=2;`;',
  'finish(); const fn = x=>x; fn(1);',
].join('\n');

for (const filepath of [
  'src/example.ts',
  'src/example.tsx',
  'scripts/example.mjs',
]) {
  const opts = { ...(await resolveConfig(filepath)), filepath };
  const result = await format(input, opts);
  assert(
    result.includes("import a from 'a';\nimport b from 'b';\n\nconst msg"),
  );
  assert(
    result.includes(
      "const msg = 'x;y'; // keep this comment\nstart(msg);\n\nif (a) {\n  stop();\n}\nfor (let i = 0; i < 2; i++)",
    ),
  );
  assert(result.includes('foo();\n  bar();\n}\n\nconst snippet'));
  assert(
    result.includes(
      '`let a=1;\\nlet b=2;`;\nfinish();\n\nconst fn = (x) => x;\n\nfn(1);',
    ),
  );
  checkSource(filepath, result);
  assert.equal(await format(result, opts), result);
  const functions = await format(
    [
      'function first(){}function second(){}',
      'const third=x=>x;const fourth=function(){}; // tail',
      '/** fifth */',
      'async function fifth(){function inner(){} const next=x=>x; next(1);}',
      'const tools={one(){},two(){},three:x=>x};',
      'class Tasks{one(){} two(){}}',
      'if(ok)run();function last(){}while(ok)stop();',
    ].join('\n'),
    opts,
  );
  assert(functions.includes('function first() {}\n\nfunction second() {}'));
  assert(functions.includes('function second() {}\n\nconst third = (x) => x;'));
  assert(functions.includes('const third = (x) => x;\n\nconst fourth'));
  assert(functions.includes('// tail\n\n/** fifth */\nasync function fifth()'));
  assert(functions.includes('function inner() {}\n\n  const next'));
  assert(functions.includes('one() {},\n\n  two() {},\n\n  three:'));
  assert(functions.includes('one() {}\n\n  two() {}'));
  assert(functions.includes('run();\n}\nfunction last() {}\nwhile (ok)'));
  assert.equal(await format(functions, opts), functions);
  assert.equal(
    await format('function a(){}function b(){}', {
      ...opts,
      separateFunctions: false,
    }),
    'function a() {}\nfunction b() {}\n',
  );
  const nested = await format(
    [
      'if(a) if(b) foo(); else bar(); else if(c) /* note */ baz(); else stop()',
      'if(a) // line',
      '  ok();',
      'if(x);',
      "const example='if(a) run();';",
      'for(let i=0;i<2;i++) if(i) go(); else stop();',
      'for(const key in obj) log(key); for(const row of rows) visit(row);',
      'while(a) a--; do foo(); while(x);',
      'begin(); switch(x){case 1: one();two(); break; default: end();} finish();',
      'function task(){read();write()} task();',
      'async function stream(){for await(const x of it) write(x);}',
    ].join('\n'),
    opts,
  );
  assert(nested.includes('else if (c) {'));
  assert(nested.includes('if(a) run();'));
  assert(nested.includes('/* note */') && nested.includes('// line'));
  assert(nested.includes('begin();\n\nswitch (x)'));
  assert(nested.includes('finish();\n\nfunction task()'));
  assert(nested.includes('write();\n}\n\ntask();'));
  const src = checkSource(filepath, nested);
  assert(ts.isIfStatement(src.statements[0].thenStatement.statements[0]));
  assert.equal(await format(nested, opts), nested);
  const typed = filepath.endsWith('mjs')
    ? ''
    : '/** Result */\nexport type Result = number; interface Data { ok: boolean }';
  const reordered = await format(
    [
      "'use client';",
      "import a from 'a';",
      'function run(){const local={id:1};return local;}',
      'const id=nextId();',
      'const dependent = {id};',
      "import b from 'b'; // end",
      '// Settings',
      'const settings={ready:true,list:[1,2]};',
      'let state = { active: false };',
      typed,
      'const dynamic={id:nextId()};',
    ].join('\n'),
    opts,
  );
  checkSource(filepath, reordered);
  assert(reordered.startsWith("'use client';"));
  assert(reordered.includes("import b from 'b'; // end\n\n"));

  if (typed) {
    assert(reordered.includes('/** Result */\nexport type Result'));
    assert(
      reordered.indexOf('interface Data') < reordered.indexOf('// Settings'),
    );
  }

  assert(reordered.includes('// Settings\nconst settings'));
  assert(
    reordered.indexOf('const settings') < reordered.indexOf('function run'),
  );
  assert(reordered.indexOf('const dependent') > reordered.indexOf('const id'));
  assert(
    reordered.indexOf('const dynamic') > reordered.indexOf('const dependent'),
  );
  assert(reordered.includes('function run() {\n  const local'));
  assert.equal(await format(reordered, opts), reordered);
}

const files = [
  'vite.config.ts',
  ...['src', 'scripts'].flatMap((root) =>
    readdirSync(root, { recursive: true }).map((file) => root + '/' + file),
  ),
].filter((path) => /\.(?:m?js|tsx?|jsx)$/.test(path));

for (const path of files) {
  checkSource(path, readFileSync(path, 'utf8'));
}

console.log(
  'Imports, declarations, arrow parameters and control braces verified in ' +
    files.length +
    ' files',
);
console.log(
  'Statement groups, comments, literal text and repeated formatting verified',
);
