import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveBasePath } from './basePath';

test('defaults empty or root base paths to /', () => {
  assert.equal(resolveBasePath(undefined), '/');
  assert.equal(resolveBasePath(''), '/');
  assert.equal(resolveBasePath('   '), '/');
  assert.equal(resolveBasePath('/'), '/');
  assert.equal(resolveBasePath('///'), '/');
});

test('normalizes GitHub Pages repository subpaths with leading and trailing slashes', () => {
  assert.equal(resolveBasePath('/solo-leveling-productivity'), '/solo-leveling-productivity/');
  assert.equal(resolveBasePath('solo-leveling-productivity'), '/solo-leveling-productivity/');
  assert.equal(resolveBasePath('/solo-leveling-productivity/'), '/solo-leveling-productivity/');
  assert.equal(resolveBasePath('  /My-Repo/subpath  '), '/My-Repo/subpath/');
});

test('preserves explicit relative base path', () => {
  assert.equal(resolveBasePath('.'), './');
  assert.equal(resolveBasePath('./'), './');
});
