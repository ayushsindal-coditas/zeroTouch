import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { cloneDirFor, cloneOrUpdate, looksLikeUrl, parseGithubUrl } from '../src/tools/clone.js';
import { sampleRepo, tmp } from './helpers.js';

test('parseGithubUrl: accepts github repo URLs in their usual forms', () => {
  const want = { owner: 'acme', repo: 'web-app', url: 'https://github.com/acme/web-app.git' };
  for (const u of ['https://github.com/acme/web-app', 'https://github.com/acme/web-app.git', 'https://github.com/acme/web-app/',
    ' https://www.github.com/acme/web-app ', 'https://github.com/acme/web-app/tree/main/src']) {
    assert.deepEqual(parseGithubUrl(u), want, u);
  }
});

test('parseGithubUrl: rejects other hosts, schemes, paths and option-like names', () => {
  for (const u of ['http://github.com/acme/web-app', 'https://gitlab.com/acme/web-app', 'git@github.com:acme/web-app.git',
    'https://github.com/acme', 'https://github.com/acme/..', 'https://github.com/../etc', 'https://github.com/acme/a b',
    'https://user:pw@github.com/acme/web-app', 'https://github.com/acme/web-app?x=1', 'C:\\repo', '--upload-pack=x']) {
    assert.equal(parseGithubUrl(u), null, u);
  }
});

test('looksLikeUrl / cloneDirFor', () => {
  assert.ok(looksLikeUrl('https://github.com/a/b'));
  assert.ok(looksLikeUrl('git@github.com:a/b.git'));
  assert.ok(!looksLikeUrl('C:\\Users\\me\\repo'));
  assert.ok(!looksLikeUrl('./repo'));
  assert.equal(cloneDirFor('/r', parseGithubUrl('https://github.com/Acme/Web')!), resolve('/r', 'acme__web'));
});

test('cloneOrUpdate: refuses an existing clone of a different repository', async () => {
  const repo = sampleRepo(); // a git repo with no origin
  await assert.rejects(cloneOrUpdate(parseGithubUrl('https://github.com/acme/web')!, repo), /not https:\/\/github\.com\/acme\/web/);
});

test('cloneOrUpdate: refuses a non-empty folder that is not a clone', async () => {
  const d = tmp('factory-notclone-');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(join(d, 'x.txt'), 'x');
  await assert.rejects(cloneOrUpdate(parseGithubUrl('https://github.com/acme/web')!, d), /not a git clone/);
});
