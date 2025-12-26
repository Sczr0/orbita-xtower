import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { InfoPanel } from '../src/ui/InfoPanel.js';

let dom = null;

function installDom() {
  dom = new JSDOM(
    '<!doctype html><html><body><div id="ui-container"></div></body></html>',
    { url: 'http://localhost/' },
  );

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
}

function teardownDom() {
  dom?.window?.close?.();
  dom = null;

  delete globalThis.window;
  delete globalThis.document;
}

beforeEach(() => {
  installDom();
});

afterEach(() => {
  teardownDom();
});

test('InfoPanel.show/hide：更新内容、状态与无障碍属性', () => {
  const panel = new InfoPanel();

  panel.show({
    name: 'Sun',
    displayName: '太阳',
    type: 'star',
    radius: 10,
    distance: 0,
    speed: 0,
    particles: 15000,
    description: '测试描述',
  });

  assert.equal(panel.isActive(), true);
  assert.equal(panel.panel.getAttribute('aria-hidden'), 'false');
  assert.equal(panel.nameEl.textContent, '太阳');
  assert.equal(panel.typeEl.textContent, '恒星');
  assert.equal(panel.descEl.textContent, '测试描述');
  assert.equal(panel.panel.dataset.type, 'star');
  assert.equal(panel.backdrop.classList.contains('active'), true);

  panel.hide();

  assert.equal(panel.isActive(), false);
  assert.equal(panel.panel.getAttribute('aria-hidden'), 'true');
  assert.equal(panel.backdrop.classList.contains('active'), false);
});

test('按 Esc 关闭科普卡片', () => {
  const panel = new InfoPanel();

  panel.show({
    displayName: '地球',
    type: 'rocky',
    radius: 3.2,
    distance: 45,
    speed: 0.01,
    particles: 1500,
    description: '测试描述',
  });

  assert.equal(panel.isActive(), true);

  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));

  assert.equal(panel.isActive(), false);
});

