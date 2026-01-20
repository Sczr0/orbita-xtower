import * as THREE from 'three';
import { SceneManager } from './scene/SceneManager.js';
import { SolarSystem } from './scene/SolarSystem.js';
import { StarField } from './scene/StarField.js';
import { InfoPanel } from './ui/InfoPanel.js';
import { HoverLabel } from './ui/HoverLabel.js';
import { getQualityProfileFromBrowser } from './utils/quality.js';

const container = document.getElementById('app');
const quality = getQualityProfileFromBrowser();
const sceneManager = new SceneManager(container, quality);

// Initialize Scene Objects
const starField = new StarField(sceneManager.scene, quality.starCount);
const solarSystem = new SolarSystem(sceneManager.scene, {
    particleMultiplier: quality.particleMultiplier,
    prefersReducedMotion: quality.prefersReducedMotion,
});
const infoPanel = new InfoPanel();
const hoverLabel = new HoverLabel();

// Interaction Logic
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredPlanet = null;
let selectedPlanet = null;
let pointerDirty = true;
let lastPointerType = 'mouse';

const planets = solarSystem.getPlanets();
const planetMeshes = planets.map((p) => p.mesh);
const planetByMesh = new Map(planets.map((p) => [p.mesh, p]));

const dragState = {
    isDown: false,
    didDrag: false,
    startX: 0,
    startY: 0,
};

const pointerPosition = { x: 0, y: 0 };

function updatePointerFromEvent(event) {
    const rect = sceneManager.renderer.domElement.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    mouse.x = x * 2 - 1;
    mouse.y = -(y * 2 - 1);
    
    pointerPosition.x = event.clientX;
    pointerPosition.y = event.clientY;
}

function pickPlanet() {
    raycaster.setFromCamera(mouse, sceneManager.camera);
    const intersects = raycaster.intersectObjects(planetMeshes);
    if (intersects.length === 0) return null;
    return planetByMesh.get(intersects[0].object) ?? null;
}

function clearSelection() {
    infoPanel.hide();
    if (selectedPlanet) {
        selectedPlanet.setSelected(false);
        selectedPlanet = null;
    }
}

function activatePlanet(planet) {
    if (!planet) {
        clearSelection();
        return;
    }

    // 点击已选中天体：切换为关闭
    if (selectedPlanet === planet && infoPanel.isActive()) {
        clearSelection();
        return;
    }

    if (selectedPlanet && selectedPlanet !== planet) {
        selectedPlanet.setSelected(false);
    }

    selectedPlanet = planet;
    selectedPlanet.setSelected(true);
    infoPanel.show(selectedPlanet.data);
}

function onPointerMove(event) {
    lastPointerType = event.pointerType || 'mouse';
    updatePointerFromEvent(event);
    pointerDirty = true;

    if (dragState.isDown) {
        const dx = event.clientX - dragState.startX;
        const dy = event.clientY - dragState.startY;
        if (dx * dx + dy * dy > 64) dragState.didDrag = true; // 8px 阈值：避免拖拽误触发点击选中
    }
}

function onPointerDown(event) {
    lastPointerType = event.pointerType || 'mouse';
    dragState.isDown = true;
    dragState.didDrag = false;
    dragState.startX = event.clientX;
    dragState.startY = event.clientY;
    updatePointerFromEvent(event);
    pointerDirty = true;
}

function onPointerUp(event) {
    dragState.isDown = false;
    updatePointerFromEvent(event);
    pointerDirty = true;

    if (dragState.didDrag) return;

    const planet = pickPlanet();
    activatePlanet(planet);
}

window.addEventListener('pointermove', onPointerMove, { passive: true });
window.addEventListener('pointerdown', onPointerDown, { passive: true });
window.addEventListener('pointerup', onPointerUp);

// 相机交互会改变拾取结果：相机变化时标记需要重新拾取（减少每帧 raycast 的开销）。
sceneManager.controls.addEventListener('change', () => {
    pointerDirty = true;
});

// Update Loop
sceneManager.onUpdate = (deltaTime) => {
    solarSystem.update(deltaTime);
    starField.update();

    // Raycasting（仅在指针移动/相机变化后执行，避免移动端每帧拾取带来的 CPU 开销）
    if (!pointerDirty) return;
    pointerDirty = false;

    // 触控设备无“hover”概念：只保留选中态，避免误闪与不必要的拾取反馈。
    if (lastPointerType !== 'mouse') {
        if (hoveredPlanet) {
            hoveredPlanet.setHovered(false);
            hoveredPlanet = null;
            document.body.style.cursor = 'default';
        }
        return;
    }

    const planet = pickPlanet();
    
    // Update Hover Label position if hovering
    if (planet) {
        hoverLabel.updatePosition(pointerPosition.x, pointerPosition.y);
    } else {
        hoverLabel.hide();
    }

    if (planet && planet !== hoveredPlanet) {
        if (hoveredPlanet) hoveredPlanet.setHovered(false);
        hoveredPlanet = planet;
        hoveredPlanet.setHovered(true);
        document.body.style.cursor = 'pointer';
        hoverLabel.show(planet.data.displayName || planet.data.name);
        return;
    }

    if (!planet && hoveredPlanet) {
        hoveredPlanet.setHovered(false);
        hoveredPlanet = null;
        document.body.style.cursor = 'default';
        hoverLabel.hide();
    }
};
