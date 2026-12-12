import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CommandSpec } from '../types/index.js';

const SAFE_SCRIPT = /^[A-Za-z0-9:_.-]+$/;
const NO_TEST_PLACEHOLDER = /no test specified/i;

type PM = 'npm' | 'pnpm' | 'yarn' | 'bun';

export function detectNodePackageManager(root: string, files: string[]): PM {
  const has = (f: string) => files.includes(f) || existsSync(join(root, f));
  if (has('pnpm-lock.yaml')) return 'pnpm';
  if (has('yarn.lock')) return 'yarn';
  if (has('bun.lockb') || has('bun.lock')) return 'bun';
  return 'npm';
}

function nodeCommands(root: string, files: string[]): { commands: CommandSpec[]; pm: PM } | null {
  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) return null;
  let pkg: any;
  try { pkg = JSON.parse(readFileSync(pkgPath, 'utf8')); } catch { return null; }
  const pm = detectNodePackageManager(root, files);
  const scripts: Record<string, string> = pkg.scripts ?? {};
  const out: CommandSpec[] = [];

  const hasDeps = Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) }).length > 0;
  if (hasDeps && !existsSync(join(root, 'node_modules'))) {
    // --ignore-scripts: don't run arbitrary postinstall hooks from a repo we don't control.
    const locked = files.some((f) => ['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lockb', 'bun.lock'].includes(f));
    const cmd = {
      npm: locked ? 'npm ci --ignore-scripts' : 'npm install --ignore-scripts',
      pnpm: locked ? 'pnpm install --frozen-lockfile --ignore-scripts' : 'pnpm install --ignore-scripts',
      yarn: 'yarn install --ignore-scripts',
      bun: 'bun install --ignore-scripts',
    }[pm];
    out.push({ name: 'install', kind: 'install', command: cmd });
  }

  const run = (s: string) => (pm === 'npm' && s === 'test' ? 'npm test' : `${pm} run ${s}`);
  const add = (script: string, kind: 'build' | 'lint' | 'test') => {
    const body = scripts[script];
    if (!body || !SAFE_SCRIPT.test(script)) return;
    if (kind === 'test' && NO_TEST_PLACEHOLDER.test(body)) return;
    out.push({ name: script, kind, command: run(script) });
  };
  add('build', 'build');
  add('lint', 'lint');
  add('typecheck', 'lint');
  add('test', 'test');
  return { commands: out, pm };
}

/**
 * Discover install/build/lint/test commands from repo files. Never assumes npm.
 * Only fixed command templates are produced (plus validated script names), so nothing here is
 * attacker-controlled free text.
 */
export function discoverCommands(root: string, files: string[]): { commands: CommandSpec[]; packageManager: string | null } {
  const commands: CommandSpec[] = [];
  let packageManager: string | null = null;
  const has = (f: string) => files.includes(f) || existsSync(join(root, f));

  const node = nodeCommands(root, files);
  if (node) { commands.push(...node.commands); packageManager = node.pm; }

  const pyTests = files.some((f) => /(^|\/)(test_[^/]*|[^/]*_test)\.py$/.test(f));
  if (has('pyproject.toml') || has('setup.py') || has('requirements.txt') || has('pytest.ini') || pyTests) {
    const text = ['pyproject.toml', 'requirements.txt', 'pytest.ini', 'tox.ini', 'setup.cfg']
      .map((f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : '')).join('\n').toLowerCase();
    if (pyTests || text.includes('pytest')) {
      commands.push({ name: 'pytest', kind: 'test', command: text.includes('pytest') ? 'python -m pytest -q' : 'python -m unittest discover' });
      packageManager ??= 'pip';
    }
  }
  if (has('go.mod')) {
    commands.push({ name: 'go build', kind: 'build', command: 'go build ./...' });
    commands.push({ name: 'go test', kind: 'test', command: 'go test ./...' });
    packageManager ??= 'go';
  }
  if (has('Cargo.toml')) {
    commands.push({ name: 'cargo build', kind: 'build', command: 'cargo build' });
    commands.push({ name: 'cargo test', kind: 'test', command: 'cargo test' });
    packageManager ??= 'cargo';
  }
  if (has('pom.xml')) {
    commands.push({ name: 'mvn test', kind: 'test', command: 'mvn -B -q test' });
    packageManager ??= 'maven';
  } else if (has('gradlew') || has('build.gradle') || has('build.gradle.kts')) {
    const g = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
    commands.push({ name: 'gradle test', kind: 'test', command: has('gradlew') ? `${g} test` : 'gradle test' });
    packageManager ??= 'gradle';
  }
  return { commands, packageManager };
}
