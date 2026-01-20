import * as THREE from 'three';

export class StarField {
    constructor(scene, count = 10000) {
        this.scene = scene;
        this.count = count;
        this.mesh = null;
        
        this.init();
    }

    init() {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        
        const color1 = new THREE.Color(0xffffff);
        const color2 = new THREE.Color(0xaaccff); // 偏蓝白

        for (let i = 0; i < this.count; i++) {
            // Random position in a large sphere
            const r = 400 + Math.random() * 800; 
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            const x = r * Math.sin(phi) * Math.cos(theta);
            const y = r * Math.sin(phi) * Math.sin(theta);
            const z = r * Math.cos(phi);

            positions.push(x, y, z);
            
            // Random size: most are small, some are larger
            const size = Math.random() < 0.9 ? 0.3 + Math.random() * 0.4 : 0.8 + Math.random() * 0.6;
            sizes.push(size);
            
            // Subtle color variation
            const mixedColor = color1.clone().lerp(color2, Math.random() * 0.5);
            colors.push(mixedColor.r, mixedColor.g, mixedColor.b);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        // Use a custom shader or size attenuation if we want per-vertex size, 
        // but for simplicity with PointsMaterial, we rely on sizeAttenuation and maybe multiple point clouds 
        // OR just keep it simple with uniform size but higher opacity first.
        // Actually, BufferGeometry doesn't support per-vertex size with basic PointsMaterial unless we use shader.
        // Let's stick to simple implementation first but brighter.
        
        const material = new THREE.PointsMaterial({
            size: 0.6, 
            vertexColors: true,
            transparent: true,
            opacity: 0.8, // Much brighter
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