import * as THREE from 'three';

export class StarField {
    constructor(scene, count = 5000) {
        this.scene = scene;
        this.count = count;
        this.mesh = null;
        
        this.init();
    }

    init() {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        // 移除颜色数组，统一使用白色

        for (let i = 0; i < this.count; i++) {
            // Random position in a large sphere
            const r = 400 + Math.random() * 400; // Distance from center (outside solar system)
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            const x = r * Math.sin(phi) * Math.cos(theta);
            const y = r * Math.sin(phi) * Math.sin(theta);
            const z = r * Math.cos(phi);

            positions.push(x, y, z);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0xffffff, // 纯白
            size: 0.3, // 减小尺寸
            transparent: true,
            opacity: 0.15, // 极低透明度，仅作为参照
            sizeAttenuation: true,
            blending: THREE.AdditiveBlending
        });

        this.mesh = new THREE.Points(geometry, material);
        this.scene.add(this.mesh);
    }

    update() {
        // Slowly rotate the background stars
        if (this.mesh) {
            this.mesh.rotation.y += 0.0001;
        }
    }
}