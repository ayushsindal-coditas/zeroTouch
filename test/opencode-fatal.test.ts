import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fatalLine } from '../src/ai/opencode.js';

test('fatalLine: a quota error from the main model is fatal and marked as quota', () => {
  const l = 'timestamp=2026-12-12T09:20:53.496Z level=ERROR run=4c6d90b9 message="stream error" providerID=opencode modelID=big-pickle session.id=ses_x small=false agent=build mode=primary error.error="AI_APICallError: Free usage limit reached. Free models work in OpenCode"';
  assert.deepEqual(fatalLine(l), { quota: true, message: 'AI_APICallError: Free usage limit reached. Free models work in OpenCode' });
});

test('fatalLine: a failed session-title call (small=true) and other log lines are ignored', () => {
  assert.equal(fatalLine('timestamp=x level=ERROR message="stream error" providerID=nvidia small=true agent=title error.error="AI_APICallError: Bad Request"'), null);
  assert.equal(fatalLine('timestamp=x level=ERROR message="stream error" small=false error.error="socket hang up"'), null);
  assert.equal(fatalLine('timestamp=x level=INFO message=loop step=0'), null);
  assert.equal(fatalLine('{"type":"text","part":{"text":"rate limit"}}'), null);
  assert.equal(fatalLine('not json {'), null);
});

test('fatalLine: a JSON error event is fatal; quota only when its message says so', () => {
  assert.deepEqual(fatalLine('{"type":"error","error":{"name":"UnknownError","data":{"message":"getaddrinfo ENOTFOUND opencode.ai"}}}'),
    { quota: false, message: 'getaddrinfo ENOTFOUND opencode.ai' });
  assert.equal(fatalLine('{"type":"error","error":{"data":{"message":"Free usage limit reached"}}}')?.quota, true);
});

test('fatalLine: an auth failure is fatal but not a quota problem', () => {
  assert.deepEqual(fatalLine('level=ERROR message="stream error" small=false error.error="AI_APICallError: Unauthorized"'), { quota: false, message: 'AI_APICallError: Unauthorized' });
});
