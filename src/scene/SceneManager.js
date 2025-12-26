import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';

export class SceneManager {
    constructor(canvasContainer, options = {}) {
        this.container = canvasContainer;
        this.scene = new THREE.Scene();
        this.scene.userData.sceneManager = this; // Link back for access
        // this.scene.background = new THREE.Color(0x000000); // Remove background to let CSS gradient show
        this.scene.background = null;

        this.options = {
            maxPixelRatio: typeof options.maxPixelRatio === 'number' ? options.maxPixelRatio : 2,
            antialias: options.antialias !== false,
            enablePostprocessing: options.enablePostprocessing !== false,
            bloom: options.bloom ?? null,
            prefersReducedMotion: Boolean(options.prefersReducedMotion),
        };

        this.width = window.innerWidth;
        this.height = window.innerHeight;

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, this.width / this.height, 0.1, 1000);
        // Initial position: Close to Sun
        this.camera.position.set(0, 5, 20);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: this.options.antialias,
            alpha: true,
        });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.options.maxPixelRatio));
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 5; // Allow closer zoom
        this.controls.maxDistance = 500;
        this.controls.enabled = false; // Disable controls during intro

        // Post Processing
        if (this.options.enablePostprocessing) {
            this.initPostProcessing();
        } else {
            this.composer = null;
        }

        // Resize handling
        window.addEventListener('resize', () => this.onWindowResize());

        // Animation Loop
        this.clock = new THREE.Clock();
        this.tick = this.tick.bind(this);
        this.tick();
    }

    initPostProcessing() {
        this.renderScene = new RenderPass(this.scene, this.camera);

        const bloom = this.options.bloom ?? { strength: 1.5, radius: 0.4, threshold: 0.85 };

        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(this.width, this.height),
            bloom.strength, // strength - 适中强度，避免过亮
            bloom.radius, // radius - 减小半径，消除“雾蒙蒙”感
            bloom.threshold // threshold - 提高阈值，只让极亮区域（太阳核心）发光
        );
        // 确保参数被正确设置
        this.bloomPass.strength = bloom.strength;
        this.bloomPass.radius = bloom.radius;
        this.bloomPass.threshold = bloom.threshold;

        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(this.renderScene);
        this.composer.addPass(this.bloomPass);
    }

    onWindowResize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.options.maxPixelRatio));

        if (this.composer) {
            this.composer.setSize(this.width, this.height);
        }
    }

    tick() {
        const deltaTime = this.clock.getDelta();
        const elapsedTime = this.clock.getElapsedTime();

        this.controls.update();

        // Update logic will go here (e.g. solarSystem.update(deltaTime))
        if (this.onUpdate) {
            this.onUpdate(deltaTime, elapsedTime);
        }

        // Render
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }

        window.requestAnimationFrame(this.tick);
    }
    animateCameraIntro() {
        // 在“减少动态效果”偏好下，不做运镜动画（更省电、也更符合无动画预期）。
        if (this.options.prefersReducedMotion) {
            this.camera.position.set(0, 60, 120);
            this.camera.lookAt(0, 0, 0);
            this.controls.enabled = true;
            this.controls.target.set(0, 0, 0);
            return;
        }

        // Animate Camera from close-up to wide shot
        gsap.to(this.camera.position, {
            x: 0,
            y: 60,
            z: 120,
            duration: 8,
            ease: "power2.inOut",
            onUpdate: () => {
                this.camera.lookAt(0, 0, 0);
            },
            onComplete: () => {
                this.controls.enabled = true;
                this.controls.target.set(0, 0, 0);
            }
        });
    }
}
