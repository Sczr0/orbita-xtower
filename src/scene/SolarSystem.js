import * as THREE from 'three';
import { Planet } from './Planet.js';
import { planetData } from '../data/planetData.js';
import gsap from 'gsap';

export class SolarSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.options = {
            particleMultiplier: typeof options.particleMultiplier === 'number' ? options.particleMultiplier : 1,
            prefersReducedMotion: Boolean(options.prefersReducedMotion),
        };
        this.planets = [];
        this.group = new THREE.Group();
        this.scene.add(this.group);

        this.init();
    }

    createCoronaTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(255, 255, 240, 1)');
        gradient.addColorStop(0.2, 'rgba(255, 220, 180, 0.8)');
        gradient.addColorStop(0.4, 'rgba(255, 150, 50, 0.4)');
        gradient.addColorStop(0.8, 'rgba(100, 40, 0, 0.1)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(canvas);
    }

    init() {
        const particleMultiplier = Math.max(0.1, this.options.particleMultiplier);

        planetData.forEach((data, index) => {
            const baseParticles = typeof data.particles === 'number' ? data.particles : 1000;
            const scaledParticles = Math.floor(baseParticles * particleMultiplier);

            // 低质量档位下仍要“看起来像一颗行星”，因此设置合理下限。
            const minParticles = data.type === 'star' ? 8000 : 1500;

            const scaledData = {
                ...data,
                particles: Math.max(minParticles, scaledParticles),
                // 土星环：粒子数同样随档位降级，避免移动端负载过高。
                ringParticles: data.hasRing ? Math.max(2000, Math.floor(5000 * particleMultiplier)) : undefined,
            };

            const planet = new Planet(scaledData);
            this.planets.push(planet);
            
            // Add planet mesh
            this.group.add(planet.mesh);
            
            // Add Sun Corona
            if (data.type === 'star') {
                const coronaTexture = this.createCoronaTexture();
                const coronaMaterial = new THREE.SpriteMaterial({
                    map: coronaTexture,
                    color: 0xffddaa,
                    transparent: true,
                    opacity: 0.8,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false, // Fix occlusion issues with orbits
                });
                const corona = new THREE.Sprite(coronaMaterial);
                // Make it larger than the sun itself
                const scale = data.radius * 3.5;
                corona.scale.set(scale, scale, scale);
                
                // Mark as corona for animation targeting if needed, though we can just animate children
                corona.userData.isCorona = true;
                
                planet.mesh.add(corona);
            }
            
            // Add orbit mesh if exists
            if (planet.orbit) {
                this.group.add(planet.orbit);
            }

            // Initial state for animation: hidden
            planet.mesh.scale.set(0, 0, 0);
            planet.mesh.material.opacity = 0;
            if (planet.orbit) {
                planet.orbit.scale.set(0, 0, 0);
                planet.orbit.material.opacity = 0;
            }
        });

        // Trigger camera animation via scene manager if available
        if (this.scene.userData.sceneManager) {
            this.scene.userData.sceneManager.animateCameraIntro();
        }
        
        this.animateIntro();
    }

    animateIntro() {
        if (this.options.prefersReducedMotion) {
            // 减少动态效果：直接设置为最终状态，避免 GSAP 动画开销与位移/缩放视觉干扰。
            this.planets.forEach((planet, index) => {
                const isSun = index === 0;
                planet.mesh.scale.set(1, 1, 1);
                planet.mesh.material.opacity = isSun ? 1 : 0.8;

                if (planet.orbit) {
                    planet.orbit.scale.set(1, 1, 1);
                    planet.orbit.material.opacity = 0.4;
                }
            });
            return;
        }

        // Staggered animation from Sun outwards
        // Sun appears first and fast
        const sun = this.planets[0];
        gsap.to(sun.mesh.scale, { x: 1, y: 1, z: 1, duration: 2, ease: "power2.out" });
        gsap.to(sun.mesh.material, { opacity: 1, duration: 2 });
        // Sun core (photosphere) and Corona animation
        if (sun.mesh.children.length > 0) {
            sun.mesh.children.forEach(child => {
                let targetOpacity = 0.15;
                if (child.userData.isStarPhotosphere) {
                    targetOpacity = 1;
                } else if (child.userData.isCorona) {
                    targetOpacity = 0.8;
                }
                
                if (child.material) {
                    // Start from 0
                    child.material.opacity = 0;
                    gsap.to(child.material, { opacity: targetOpacity, duration: 2 });
                }
            });
        }

        // Other planets appear as camera pulls back
        this.planets.forEach((planet, index) => {
            if (index === 0) return; // Skip Sun

            // Delay based on distance/index to match camera pull back
            // Camera animation is 8s total.
            const delay = 1.5 + (index * 0.6);

            // Animate Planet
            gsap.to(planet.mesh.scale, {
                x: 1, y: 1, z: 1,
                duration: 1.5,
                delay: delay,
                ease: "back.out(1.7)"
            });
            
            // Animate Planet Opacity
            gsap.to(planet.mesh.material, {
                opacity: 0.85,
                duration: 1.5,
                delay: delay
            });

            // Animate Core Opacity
            if (planet.mesh.children.length > 0) {
                planet.mesh.children.forEach(child => {
                    if (child.material) {
                        gsap.to(child.material, { 
                            opacity: 0.15, // Target opacity for core
                            duration: 1.5, 
                            delay: delay 
                        });
                    }
                });
            }

            // Animate Orbit
            if (planet.orbit) {
                gsap.to(planet.orbit.scale, {
                    x: 1, y: 1, z: 1,
                    duration: 2,
                    delay: delay + 0.5,
                    ease: "power2.out"
                });
                gsap.to(planet.orbit.material, {
                    opacity: 0.4, // Target opacity for orbit particles
                    duration: 2,
                    delay: delay + 0.5
                });
            }
        });
    }

    update(deltaTime) {
        this.planets.forEach(planet => {
            planet.update(deltaTime);
        });
    }

    getPlanets() {
        return this.planets;
    }
}
