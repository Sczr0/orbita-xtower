import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Planet } from '../src/scene/Planet.js';

test('太阳为纯白两部分：内部光球 + 外部体积粒子', () => {
  const sun = new Planet({
    name: 'Sun',
    displayName: '太阳',
    type: 'star',
    radius: 10,
    distance: 0,
    speed: 0,
    particles: 50,
  });

  // 外部体积粒子：关闭 depthWrite 防止自遮挡导致的亮区跳变
  assert.equal(sun.mesh.material.depthWrite, false);

  const photosphere = sun.mesh.children.find((c) => c.userData?.isStarPhotosphere);
  assert.ok(photosphere, '应存在太阳内部光球 Mesh 子对象');
  assert.equal(photosphere.material.color.getHex(), 0xffffff);
  assert.ok(
    photosphere.geometry.parameters.radius <= sun.data.radius * 0.6,
    '内部光球不要太大'
  );
});

test('非恒星粒子默认保留 depthWrite', () => {
  const earth = new Planet({
    name: 'Earth',
    displayName: '地球',
    type: 'rocky',
    radius: 3.2,
    distance: 45,
    speed: 0.01,
    particles: 50,
  });

  assert.equal(earth.mesh.material.depthWrite, true);
});
