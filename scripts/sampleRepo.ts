import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

/** Creates a tiny zero-dependency Node repo (node:test) with one committed baseline of passing tests. */
export function createSampleRepo(dir: string): void {
  mkdirSync(join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'test'), { recursive: true });
  const w = (p: string, c: string) => writeFileSync(join(dir, p), c);
  w('package.json', JSON.stringify({
    name: 'sample-calc', version: '1.0.0', type: 'module',
    scripts: { test: 'node --test' },
  }, null, 2) + '\n');
  w('README.md', '# sample-calc\n\nA tiny calculator library.\n\n## API\n- `add(a, b)`\n- `subtract(a, b)`\n- `multiply(a, b)`\n');
  w('src/calc.js', `// Simple calculator module. All functions validate that inputs are finite numbers.
function assertNumber(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    throw new TypeError('Expected a finite number');
  }
}

export function add(a, b) {
  assertNumber(a);
  assertNumber(b);
  return a + b;
}

export function subtract(a, b) {
  assertNumber(a);
  assertNumber(b);
  return a - b;
}

export function multiply(a, b) {
  assertNumber(a);
  assertNumber(b);
  return a * b;
}
`);
  w('test/calc.test.js', `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, subtract, multiply } from '../src/calc.js';

test('add', () => {
  assert.equal(add(2, 3), 5);
});

test('subtract', () => {
  assert.equal(subtract(5, 3), 2);
});

test('multiply', () => {
  assert.equal(multiply(4, 3), 12);
});

test('rejects non-numbers', () => {
  assert.throws(() => add('1', 2), TypeError);
});
`);
  const g = (...a: string[]) => execFileSync('git', ['-c', 'user.name=demo', '-c', 'user.email=demo@localhost', ...a], { cwd: dir, stdio: 'pipe' });
  g('init', '-q', '-b', 'main');
  g('add', '-A');
  g('commit', '-q', '-m', 'Initial commit');
}
