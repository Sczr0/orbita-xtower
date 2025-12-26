import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pwaManifest } from '../vite.config.js';

test('pwa: manifest 基本字段存在', () => {
  assert.equal(pwaManifest.short_name, 'Orbita');
  assert.equal(pwaManifest.display, 'standalone');
  assert.ok(Array.isArray(pwaManifest.icons));
  assert.ok(pwaManifest.icons.some((i) => i.sizes === '192x192'));
  assert.ok(pwaManifest.icons.some((i) => i.sizes === '512x512'));
  assert.ok(pwaManifest.icons.some((i) => i.purpose === 'maskable'));
});

test('pwa: index.html 包含 manifest link', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /rel=\"manifest\"/);
  assert.match(html, /manifest\.webmanifest/);
});
