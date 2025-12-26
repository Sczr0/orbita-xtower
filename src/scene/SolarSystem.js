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

    init() {
        const particleMultiplier = Math.max(0.1, this.options.particleMultiplier);

        planetData.forEach((data) => {
            const baseParticles = typeof data.particles === 'number' ? data.particles : 1000;
            const scaledParticles = Math.floor(baseParticles * particleMultiplier);

            // 低质量档位下仍要“看起来像一颗行星”，因此设置合理下限。
            const minParticles = data.type === 'star' ? 6000 : 360;

            const scaledData = {
                ...data,
                particles: Math.max(minParticles, scaledParticles),
                // 土星环：粒子数同样随档位降级，避免移动端负载过高。
                ringParticles: data.hasRing ? Math.max(800, Math.floor(3000 * particleMultiplier)) : undefined,
            };

            const planet = new Planet(scaledData);
            this.planets.push(planet);
            
            // Add planet mesh
            this.group.add(planet.mesh);
            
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
            
            gsap.to(planet.mesh.material, {
                opacity: 0.8,
                duration: 1.5,
                delay: delay
            });

            // Animate Orbit
            if (planet.orbit) {
                gsap.to(planet.orbit.scale, {
                    x: 1, y: 1, z: 1,
                    duration: 2,
                    delay: delay,
                    ease: "power2.out"
                });
                gsap.to(planet.orbit.material, {
                    opacity: 0.4,
                    duration: 2,
                    delay: delay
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
