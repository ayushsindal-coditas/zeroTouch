import { existsSync, readFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { git } from '../tools/git.js';
import { discoverCommands } from '../testing/discovery.js';
import type { RepoAnalysis } from '../types/index.js';

const LANG_BY_EXT: Record<string, string> = {
  '.ts': 'TypeScript', '.tsx': 'TypeScript', '.js': 'JavaScript', '.jsx': 'JavaScript', '.mjs': 'JavaScript',
  '.cjs': 'JavaScript', '.py': 'Python', '.go': 'Go', '.rs': 'Rust', '.java': 'Java', '.kt': 'Kotlin',
  '.cs': 'C#', '.rb': 'Ruby', '.php': 'PHP', '.c': 'C', '.h': 'C', '.cpp': 'C++', '.swift': 'Swift',
};

const FRAMEWORK_DEPS: Record<string, string> = {
  express: 'Express', react: 'React', next: 'Next.js', vue: 'Vue', '@angular/core': 'Angular', svelte: 'Svelte',
  fastify: 'Fastify', '@nestjs/core': 'NestJS', koa: 'Koa', jest: 'Jest', vitest: 'Vitest', mocha: 'Mocha',
  typescript: 'TypeScript (tsc)', eslint: 'ESLint', prettier: 'Prettier',
};

const CONFIG_FILES = [
  'package.json', 'tsconfig.json', 'pyproject.toml', 'setup.py', 'setup.cfg', 'requirements.txt', 'pytest.ini',
  'tox.ini', 'go.mod', 'Cargo.toml', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'Makefile', 'Dockerfile',
  '.eslintrc', '.eslintrc.json', '.eslintrc.js', 'eslint.config.js', 'eslint.config.mjs', '.prettierrc',
  'jest.config.js', 'vitest.config.ts', 'CLAUDE.md', 'CONTRIBUTING.md',
];

export const TEST_FILE_RE =
  /(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[cm]?[jt]sx?$|_test\.(go|py)$|(^|\/)test_[^/]*\.py$|Tests?\.(java|kt|cs)$/;

const SECRET_PATH_RE = /(^|\/)(\.env[^/]*|[^/]*\.(pem|key|p12|pfx)|id_rsa[^/]*|\.npmrc|\.pypirc|secrets?\/.*)$/i;

export function isTestFile(path: string): boolean {
  return TEST_FILE_RE.test(path.replace(/\\/g, '/'));
}

function readJson(path: string): any | null {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; }
}

export function rankRelevant(files: string[], featureRequest: string, limit = 40): string[] {
  const words = [...new Set(featureRequest.toLowerCase().match(/[a-z][a-z0-9_]{3,}/g) ?? [])];
  const scored = files
    .filter((f) => !isTestFile(f) && LANG_BY_EXT[extname(f)])
    .map((f) => {
      const lower = f.toLowerCase();
      const hits = words.filter((w) => lower.includes(w)).length;
      const depth = f.split('/').length;
      return { f, score: hits * 10 - depth };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.f);
}

/** Analyze a checked-out tree (the isolated worktree). Uses `git ls-files` so ignored/untracked junk is skipped. */
export async function analyzeRepository(root: string, featureRequest: string): Promise<RepoAnalysis> {
  const listed = (await git(root, ['ls-files'])).split('\n').filter(Boolean);
  const files = listed.filter((f) => !SECRET_PATH_RE.test(f));

  const languages: Record<string, number> = {};
  for (const f of files) {
    const lang = LANG_BY_EXT[extname(f)];
    if (lang) languages[lang] = (languages[lang] ?? 0) + 1;
  }

  const pkg = readJson(join(root, 'package.json'));
  const deps = pkg ? Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) }) : [];
  const frameworks = deps.filter((d) => FRAMEWORK_DEPS[d]).map((d) => FRAMEWORK_DEPS[d]!);
  if (existsSync(join(root, 'pyproject.toml')) || existsSync(join(root, 'requirements.txt'))) {
    const text = ['pyproject.toml', 'requirements.txt'].map((f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : '')).join('\n').toLowerCase();
    for (const [needle, name] of [['django', 'Django'], ['flask', 'Flask'], ['fastapi', 'FastAPI'], ['pytest', 'pytest']] as const) {
      if (text.includes(needle)) frameworks.push(name);
    }
  }

  const configFiles = files.filter((f) => CONFIG_FILES.includes(basename(f)) && f.split('/').length <= 2);
  const readme = files.find((f) => /^readme(\.md)?$/i.test(f));
  const { commands, packageManager } = discoverCommands(root, files);

  return {
    rootPath: root,
    languages,
    frameworks: [...new Set(frameworks)],
    packageManager,
    packageJson: pkg ? { name: pkg.name, scripts: pkg.scripts ?? {}, dependencies: deps } : null,
    configFiles,
    testFiles: files.filter(isTestFile),
    relevantFiles: rankRelevant(files, featureRequest),
    fileCount: files.length,
    readmeExcerpt: readme ? readFileSync(join(root, readme), 'utf8').slice(0, 1500) : null,
    commands,
  };
}
