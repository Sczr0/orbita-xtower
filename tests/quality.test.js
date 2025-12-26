import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getQualityProfile, persistQualityOverride } from '../src/utils/quality.js';

class MemoryStorage {
  constructor(initial = {}) {
    this.map = new Map(Object.entries(initial));
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

test('quality: URL 覆盖优先级最高', () => {
  const storage = new MemoryStorage({ 'orbita:quality': 'high' });
  const profile = getQualityProfile({
    urlSearch: '?quality=low',
    storage,
    width: 1400,
    deviceMemory: 16,
    hardwareConcurrency: 16,
  });
  assert.equal(profile.tier, 'low');
  assert.equal(profile.tierSource, 'url');
});

test('quality: localStorage 覆盖在 auto 之前', () => {
  const storage = new MemoryStorage({ 'orbita:quality': 'medium' });
  const profile = getQualityProfile({
    urlSearch: '',
    storage,
    width: 1400,
    deviceMemory: 16,
    hardwareConcurrency: 16,
  });
  assert.equal(profile.tier, 'medium');
  assert.equal(profile.tierSource, 'storage');
});

test('quality: prefers-reduced-motion 强制 low', () => {
  const profile = getQualityProfile({
    urlSearch: '',
    storage: null,
    prefersReducedMotion: true,
    width: 1400,
    deviceMemory: 16,
    hardwareConcurrency: 16,
  });
  assert.equal(profile.tier, 'low');
  assert.equal(profile.tierSource, 'reduced-motion');
  assert.equal(profile.prefersReducedMotion, true);
});

test('quality: 移动端默认 medium（非低端）', () => {
  const profile = getQualityProfile({
    urlSearch: '',
    storage: null,
    width: 390,
    pointerCoarse: true,
    deviceMemory: 8,
    hardwareConcurrency: 8,
  });
  assert.equal(profile.tier, 'medium');
  assert.equal(profile.maxPixelRatio, 1.5);
  assert.equal(profile.enablePostprocessing, true);
});

test('quality: 低端设备自动降到 low', () => {
  const profile = getQualityProfile({
    urlSearch: '',
    storage: null,
    width: 390,
    pointerCoarse: true,
    deviceMemory: 2,
    hardwareConcurrency: 4,
  });
  assert.equal(profile.tier, 'low');
  assert.equal(profile.enablePostprocessing, false);
  assert.equal(profile.antialias, false);
});

test('quality: persistQualityOverride 写入与清除', () => {
  const storage = new MemoryStorage();
  assert.equal(persistQualityOverride('high', storage), true);
  assert.equal(storage.getItem('orbita:quality'), 'high');

  assert.equal(persistQualityOverride(null, storage), true);
  assert.equal(storage.getItem('orbita:quality'), null);
});

