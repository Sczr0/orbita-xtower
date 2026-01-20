import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

export class SceneManager {
    constructor(canvasContainer, options = {}) {
        this.container = canvasContainer;
        this.scene = new THREE.Scene();
        this.scene.userData.sceneManager = this;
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
        this.camera = new THREE.PerspectiveCamera(50, this.width / this.height, 0.1, 2000);
        this.camera.position.set(0, 50, 150);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: this.options.antialias,
            alpha: true,
            powerPreference: "high-performance",
        });
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.options.maxPixelRatio));
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 5;
        this.controls.maxDistance = 800;
        this.controls.enabled = false;

        // Post Processing
        if (this.options.enablePostprocessing) {
            this.initPostProcessing();
        } else {
            this.composer = null;
        }

        window.addEventListener('resize', () => this.onWindowResize());

        this.clock = new THREE.Clock();
        this.tick = this.tick.bind(this);
        this.tick();
    }

    initPostProcessing() {
        this.composer = new EffectComposer(this.renderer);
        
        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        // 1. Bloom
        const bloom = this.options.bloom ?? { strength: 2.0, radius: 0.5, threshold: 0.2 };
        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(this.width, this.height),
            bloom.strength,
            bloom.radius,
            bloom.threshold
        );
        this.composer.addPass(this.bloomPass);

        // 2. Vignette (Custom Shader)
        const vignetteShader = {
            uniforms: {
                "tDiffuse": { value: null },
                "offset": { value: 1.0 },
                "darkness": { value: 1.1 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
                }
            `,
            fragmentShader: `
                uniform float offset;
                uniform float darkness;
                uniform sampler2D tDiffuse;
                varying vec2 vUv;
                void main() {
                    vec4 texel = texture2D( tDiffuse, vUv );
                    vec2 uv = ( vUv - 0.5 ) * 2.0;
                    float dist = dot( uv, uv );
                    gl_FragColor = vec4( texel.rgb * ( 1.0 - dist * offset * 0.5 * darkness ), texel.a );
                }
            `
        };
        const vignettePass = new ShaderPass(vignetteShader);
        this.composer.addPass(vignettePass);

        // 3. Output Pass (Handles ToneMapping and ColorSpace)
        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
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
        if (this.composer && this.options.enablePostprocessing) {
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
        // Start close to the sun
        this.camera.position.set(0, 10, 20);
        this.camera.lookAt(0, 0, 0);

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
