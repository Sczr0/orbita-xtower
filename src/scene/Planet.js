import * as THREE from 'three';
import gsap from 'gsap';

let softParticleTexture = null;

function getSoftParticleTexture() {
    if (softParticleTexture) return softParticleTexture;

    // 生成一个柔和的圆形 alpha 纹理：避免 Points 默认方形导致太阳“块状发光”而显得廉价
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    const center = (size - 1) / 2;
    const maxDist = center; // 以边缘为半径，确保 alpha 在边缘为 0，避免点精灵呈现“方块感”

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = x - center;
            const dy = y - center;
            const dist = Math.sqrt(dx * dx + dy * dy) / maxDist; // 0..~1.41（边缘=1，角落>1）

            // 软边圆：中心亮，边缘快速衰减
            const a = dist <= 1 ? Math.pow(1 - dist, 1.8) : 0;
            const alpha = Math.max(0, Math.min(255, Math.round(a * 255)));

            const idx = (y * size + x) * 4;
            data[idx + 0] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
            data[idx + 3] = alpha;
        }
    }

    softParticleTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    softParticleTexture.wrapS = THREE.ClampToEdgeWrapping;
    softParticleTexture.wrapT = THREE.ClampToEdgeWrapping;
    softParticleTexture.magFilter = THREE.LinearFilter;
    softParticleTexture.minFilter = THREE.LinearFilter;
    softParticleTexture.generateMipmaps = false;
    softParticleTexture.needsUpdate = true;
    return softParticleTexture;
}

export class Planet {
    constructor(data) {
        this.data = data;
        this.mesh = null;
        this.orbit = null;
        this.angle = Math.random() * Math.PI * 2;
        this.isSelected = false;
        this.isHovered = false;

        this.init();
    }

    init() {
        const particleCount = this.data.particles;
        const type = this.data.type || 'rocky';
        const texture = getSoftParticleTexture();

        // 1. Create Planet Particles
        if (type === 'star') {
            const radius = this.data.radius;
            const starParticleCount = Math.floor(particleCount * 1.8);

            // 1) Photosphere
            const photosphereRadius = radius * 0.25;
            const photosphereMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const photosphere = new THREE.Mesh(
                new THREE.SphereGeometry(photosphereRadius, 32, 32),
                photosphereMaterial
            );
            photosphere.userData = { isStarPhotosphere: true };

            // 2) Volume Particles
            const shellInner = photosphereRadius * 1.05;
            const shellOuter = radius;
            const geometry = new THREE.BufferGeometry();
            const positions = [];
            const colors = [];

            const baseColor = new THREE.Color(0xffffff);
            const inner3 = Math.pow(shellInner, 3);
            const outer3 = Math.pow(shellOuter, 3);

            for (let i = 0; i < starParticleCount; i++) {
                const r = Math.cbrt(inner3 + Math.random() * (outer3 - inner3));
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(x, y, z);

                const t = (r - shellInner) / (shellOuter - shellInner);
                const radialBoost = 0.8 + 0.2 * Math.pow(1 - t, 2);
                const intensity = (0.95 + Math.random() * 0.05) * radialBoost;
                colors.push(baseColor.r * intensity, baseColor.g * intensity, baseColor.b * intensity);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: 0.35,
                transparent: true,
                opacity: 0.2,
                map: texture,
                alphaMap: texture,
                vertexColors: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            this.mesh = new THREE.Points(geometry, material);
            this.mesh.add(photosphere);
        } else {
            const geometry = new THREE.BufferGeometry();
            const positions = [];
            const colors = [];
            const baseColor = new THREE.Color(this.data.color || 0xffffff);

            for (let i = 0; i < particleCount; i++) {
                let r, theta, phi;
                if (type === 'gas' || type === 'ice') {
                    theta = Math.random() * Math.PI * 2;
                    phi = Math.acos(2 * Math.random() - 1);
                    const bands = Math.sin(phi * 12);
                    const bandFactor = bands > 0 ? 1.01 : 0.99;
                    r = this.data.radius * bandFactor * (0.96 + Math.random() * 0.08);
                } else {
                    theta = Math.random() * Math.PI * 2;
                    phi = Math.acos(2 * Math.random() - 1);
                    r = this.data.radius * (0.98 + Math.random() * 0.04);
                }

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(x, y, z);

                // Add subtle color variation
                const colorVar = 0.85 + Math.random() * 0.15;
                colors.push(baseColor.r * colorVar, baseColor.g * colorVar, baseColor.b * colorVar);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: 0.22,
                transparent: true,
                opacity: 0.85,
                map: texture,
                alphaMap: texture,
                vertexColors: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            this.mesh = new THREE.Points(geometry, material);

            // Add inner core for better visibility
            const coreGeometry = new THREE.SphereGeometry(this.data.radius * 0.85, 32, 32);
            const coreMaterial = new THREE.MeshBasicMaterial({
                color: this.data.color || 0xffffff,
                transparent: true,
                opacity: 0.15 // Low opacity to keep the ethereal look but add volume
            });
            const core = new THREE.Mesh(coreGeometry, coreMaterial);
            this.mesh.add(core);
        }

        this.mesh.userData = { planet: this };

        // 2. Create Orbit (Particle Ring)
        if (this.data.distance > 0) {
            // Increase point count for a smoother but dotted look
            const orbitPoints = Math.max(360, Math.floor(this.data.distance * 8)); 
            const orbitGeometry = new THREE.BufferGeometry();
            const orbitPositions = [];
            
            for (let i = 0; i < orbitPoints; i++) {
                const angle = (i / orbitPoints) * Math.PI * 2;
                orbitPositions.push(
                    Math.cos(angle) * this.data.distance,
                    0,
                    Math.sin(angle) * this.data.distance
                );
            }
            
            orbitGeometry.setAttribute('position', new THREE.Float32BufferAttribute(orbitPositions, 3));
            
            // Use PointsMaterial instead of LineBasicMaterial
            const orbitMaterial = new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.15,          // Small dots
                transparent: true,
                opacity: 0.4,        // Visible but subtle
                sizeAttenuation: true,
                blending: THREE.AdditiveBlending
            });
            
            this.orbit = new THREE.Points(orbitGeometry, orbitMaterial);
        }

        // 3. Create Saturn Ring
        if (this.data.hasRing) {
            this.createRings(texture);
        }
    }

    setSelected(selected) {
        this.isSelected = selected;
        const targetOpacity = selected ? 1.0 : (this.data.type === 'star' ? 0.2 : 0.85);
        const targetScale = selected ? 1.2 : 1.0;

        gsap.to(this.mesh.material, {
            opacity: targetOpacity,
            duration: 0.4,
            ease: "power2.out"
        });

        gsap.to(this.mesh.scale, {
            x: targetScale,
            y: targetScale,
            z: targetScale,
            duration: 0.6,
            ease: "back.out(1.7)"
        });

        if (this.orbit) {
            gsap.to(this.orbit.material, {
                opacity: selected ? 0.4 : 0.15,
                duration: 0.4
            });
        }
    }

    setHovered(hovered) {
        if (this.isSelected) return;
        this.isHovered = hovered;
        const targetScale = hovered ? 1.1 : 1.0;
        
        gsap.to(this.mesh.scale, {
            x: targetScale,
            y: targetScale,
            z: targetScale,
            duration: 0.3,
            ease: "power2.out"
        });
    }

    update(deltaTime) {
        if (this.data.distance > 0) {
            // Increase orbital speed to make movement more visible
            this.angle += this.data.speed * deltaTime * 10;
            this.mesh.position.x = Math.cos(this.angle) * this.data.distance;
            this.mesh.position.z = Math.sin(this.angle) * this.data.distance;
        }

        // Self rotation
        this.mesh.rotation.y += deltaTime * 0.2;
    }

    createRings(texture) {
        const innerRadius = this.data.radius * 1.5;
        const outerRadius = this.data.radius * 2.5;
        const ringParticles = this.data.ringParticles || 2000;
        
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const baseColor = new THREE.Color(0xaaaaaa);

        for (let i = 0; i < ringParticles; i++) {
            const r = innerRadius + Math.random() * (outerRadius - innerRadius);
            const theta = Math.random() * Math.PI * 2;
            
            // Cassini division simulation
            const normR = (r - innerRadius) / (outerRadius - innerRadius);
            if (normR > 0.6 && normR < 0.65 && Math.random() > 0.1) continue;

            const x = r * Math.cos(theta);
            const z = r * Math.sin(theta);
            const y = (Math.random() - 0.5) * 0.05;
            positions.push(x, y, z);

            const colorVar = 0.8 + Math.random() * 0.4;
            colors.push(baseColor.r * colorVar, baseColor.g * colorVar, baseColor.b * colorVar);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.1,
            transparent: true,
            opacity: 0.4,
            map: texture,
            alphaMap: texture,
            vertexColors: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const ringMesh = new THREE.Points(geometry, material);
        ringMesh.rotation.x = Math.PI * 0.1;
        ringMesh.rotation.z = Math.PI * 0.05;
        this.mesh.add(ringMesh);
    }
}
