import * as THREE from 'three';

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
            const a = dist <= 1 ? Math.pow(1 - dist, 2.6) : 0;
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
        this.angle = Math.random() * Math.PI * 2; // Random start angle

        this.init();
    }

    init() {
        const particleCount = this.data.particles;
        const type = this.data.type || 'rocky';
        const texture = getSoftParticleTexture();

        // 1. Create Planet Particles
        // 太阳：纯白两层结构（内部光球 + 外部均匀体积粒子），既保留层次又避免过曝成一团
        if (type === 'star') {
            const radius = this.data.radius;
            // 外层体积粒子要更“像太阳”：更密、更亮（仅对恒星生效）
            const starParticleCount = Math.floor(particleCount * 1.8);

            // 1) 内部：纯白光球（不要太大）
            const photosphereRadius = radius * 0.25;
            const photosphereMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const photosphere = new THREE.Mesh(
                new THREE.SphereGeometry(photosphereRadius, 28, 28),
                photosphereMaterial
            );
            photosphere.userData = { isStarPhotosphere: true };
            photosphere.renderOrder = 0;

            // 2) 外部：白色粒子均匀占据的空间（球壳体积均匀采样）
            const shellInner = photosphereRadius * 1.06;
            const shellOuter = radius;

            const geometry = new THREE.BufferGeometry();
            const positions = [];
            const colors = [];

            const baseColor = new THREE.Color(0xffffff);
            const inner3 = shellInner * shellInner * shellInner;
            const outer3 = shellOuter * shellOuter * shellOuter;

            for (let i = 0; i < starParticleCount; i++) {
                // 均匀体积：r^3 线性插值
                const r = Math.cbrt(inner3 + Math.random() * (outer3 - inner3));
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(x, y, z);

                // 仍保持纯白，但加入很小的强度抖动以避免“塑料感”
                const t = (r - shellInner) / (shellOuter - shellInner); // 0..1
                const radialBoost = 0.75 + 0.25 * Math.pow(1 - t, 1.6); // 内侧更亮，外侧仍保持可见
                const intensity = (0.97 + Math.random() * 0.03) * radialBoost;
                colors.push(baseColor.r * intensity, baseColor.g * intensity, baseColor.b * intensity);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.21,
                transparent: true,
                opacity: 0.075,
                map: texture,
                alphaMap: texture,
                vertexColors: true,
                // 外层为体积粒子：关闭 depthWrite 避免自遮挡导致的亮区跳变
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            this.mesh = new THREE.Points(geometry, material);
            this.mesh.renderOrder = 1;
            this.mesh.add(photosphere);
        } else {
            const geometry = new THREE.BufferGeometry();
            const positions = [];

            for (let i = 0; i < particleCount; i++) {
                let r, theta, phi;

                if (type === 'gas' || type === 'ice') {
                    // 气态/冰巨星：带状分布
                    theta = Math.random() * Math.PI * 2;
                    phi = Math.acos(2 * Math.random() - 1);

                    // 制造条纹效果：根据纬度(phi)调整半径
                    const bands = Math.sin(phi * 10);
                    const bandFactor = bands > 0 ? 1.02 : 0.98; // 凹凸感

                    r = this.data.radius * bandFactor * (0.95 + Math.random() * 0.1);
                } else {
                    // 岩石行星：紧凑，边缘锐利
                    theta = Math.random() * Math.PI * 2;
                    phi = Math.acos(2 * Math.random() - 1);
                    r = this.data.radius * (0.99 + Math.random() * 0.02);
                }

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);

                positions.push(x, y, z);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

            // 根据类型调整材质属性
            let particleSize = 0.15;
            let opacity = 0.8;
            let color = 0xffffff;

            if (type === 'gas' || type === 'ice') {
                particleSize = 0.18; // 气态行星粒子稍大，产生体积感
                // 使用了软边 alphaMap 后，实际可见亮度会明显下降；提高不透明度以保持可读性
                opacity = 0.45;
                color = 0x888888; // 灰色，降低亮度
            } else {
                particleSize = 0.12; // 岩石行星粒子细密
                // 使用了软边 alphaMap 后，实际可见亮度会明显下降；提高不透明度以保持可读性
                opacity = 0.55;
                color = 0x888888; // 灰色
            }

            const material = new THREE.PointsMaterial({
                color: color,
                size: particleSize,
                transparent: true,
                opacity: opacity,
                map: texture,
                alphaMap: texture,
                depthWrite: true,
                blending: THREE.AdditiveBlending
            });

            this.mesh = new THREE.Points(geometry, material);
        }

        this.mesh.userData = { isPlanet: true, name: this.data.name, displayName: this.data.displayName };

        // 记录材质默认状态，用于 hover/选中时的视觉回退
        this.defaultMaterialSize = this.mesh.material.size;
        this.defaultMaterialOpacity = this.mesh.material.opacity;
        this.isHovered = false;
        this.isSelected = false;

        // 2. Create Orbit Line (Visual guide) - 虚空化处理
        if (this.data.distance > 0) {
            const orbitRadius = this.data.distance;
            // 减少粒子数量，制造稀疏感
            // 减少粒子数量，制造稀疏感，点虚线效果
            const orbitParticles = Math.floor(orbitRadius * 1.5);
            const orbitGeometry = new THREE.BufferGeometry();
            const orbitPositions = [];

            for (let i = 0; i < orbitParticles; i++) {
                const angle = (i / orbitParticles) * Math.PI * 2;
                const x = Math.cos(angle) * orbitRadius;
                const z = Math.sin(angle) * orbitRadius;
                orbitPositions.push(x, 0, z);
            }

            orbitGeometry.setAttribute('position', new THREE.Float32BufferAttribute(orbitPositions, 3));

            const orbitMaterial = new THREE.PointsMaterial({
                color: 0xffffff, // 白色
                size: 0.05, // 极细微的点
                transparent: true,
                opacity: 0.1, // 极低透明度，退居背景
                blending: THREE.AdditiveBlending
            });

            this.orbit = new THREE.Points(orbitGeometry, orbitMaterial);
        }

        // 3. Create Saturn's Rings if needed
        if (this.data.hasRing) {
            this.createRings();
        }
    }

    createRings() {
        const innerRadius = this.data.radius * 1.4;
        const outerRadius = this.data.radius * 2.2;
        const ringParticles = typeof this.data.ringParticles === 'number' ? this.data.ringParticles : 3000; // 默认值：3000
        
        const ringGeometry = new THREE.BufferGeometry();
        const ringPositions = [];

        // 卡西尼环缝模拟：定义缝隙区间 (归一化 0-1 或具体半径)
        // 假设 innerRadius 到 outerRadius 之间
        const gapStart = innerRadius + (outerRadius - innerRadius) * 0.6;
        const gapEnd = innerRadius + (outerRadius - innerRadius) * 0.7;

        for(let i=0; i<ringParticles; i++) {
            // Random radius between inner and outer
            let r = innerRadius + Math.random() * (outerRadius - innerRadius);
            
            // 如果落在缝隙里，重新随机，或者简单地跳过（跳过会导致总数减少，这里选择重新随机直到不在缝隙）
            // 为了简单高效，如果落在缝隙，就往两边推
            if (r > gapStart && r < gapEnd) {
                if (Math.random() > 0.5) r = gapEnd + Math.random() * (outerRadius - gapEnd);
                else r = innerRadius + Math.random() * (gapStart - innerRadius);
            }

            const theta = Math.random() * Math.PI * 2;
            
            const x = r * Math.cos(theta);
            const z = r * Math.sin(theta);
            // 极薄的环
            const y = (Math.random() - 0.5) * 0.05;
            
            ringPositions.push(x, y, z);
        }

        ringGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ringPositions, 3));
        
        const ringMaterial = new THREE.PointsMaterial({
            color: 0xaaaaaa, // 稍微灰一点
            size: 0.05, // 极细
            transparent: true,
            opacity: 0.2, // 降低透明度
            blending: THREE.AdditiveBlending
        });

        const ringMesh = new THREE.Points(ringGeometry, ringMaterial);
        // Tilt the ring a bit
        ringMesh.rotation.x = Math.PI / 6;
        ringMesh.rotation.y = Math.PI / 8;
        
        this.mesh.add(ringMesh);
    }

    update(deltaTime) {
        // Rotate planet itself
        this.mesh.rotation.y += 0.2 * deltaTime;

        // Orbit around sun (0,0,0)
        if (this.data.distance > 0) {
            this.angle += this.data.speed * deltaTime * 10; // Speed multiplier for visual effect
            this.mesh.position.x = Math.cos(this.angle) * this.data.distance;
            this.mesh.position.z = Math.sin(this.angle) * this.data.distance;
        }

        // Rotate orbit line slightly for visual flow
        if (this.orbit) {
            this.orbit.rotation.y += 0.02 * deltaTime;
        }
    }

    highlight(isActive) {
        this.setHovered(isActive);
    }

    applyMaterialState() {
        if (!this.mesh?.material) return;

        // 选中优先级高于 hover；数值采用相对增益，避免不同类型行星被强行拉到同一亮度。
        const hoverScale = 1.18;
        const selectScale = 1.35;
        const hoverOpacityBoost = 0.12;
        const selectOpacityBoost = 0.22;

        if (this.isSelected) {
            this.mesh.material.size = this.defaultMaterialSize * selectScale;
            this.mesh.material.opacity = Math.min(1, this.defaultMaterialOpacity + selectOpacityBoost);
            return;
        }

        if (this.isHovered) {
            this.mesh.material.size = this.defaultMaterialSize * hoverScale;
            this.mesh.material.opacity = Math.min(1, this.defaultMaterialOpacity + hoverOpacityBoost);
            return;
        }

        this.mesh.material.size = this.defaultMaterialSize;
        this.mesh.material.opacity = this.defaultMaterialOpacity;
    }

    setHovered(isHovered) {
        this.isHovered = isHovered;
        this.applyMaterialState();
    }

    setSelected(isSelected) {
        this.isSelected = isSelected;
        this.applyMaterialState();
    }
}
