
export class HoverLabel {
    constructor() {
        this.element = document.createElement('div');
        this.element.className = 'hover-label';
        this.element.style.position = 'absolute';
        this.element.style.pointerEvents = 'none';
        this.element.style.padding = '4px 8px';
        this.element.style.background = 'rgba(0, 0, 0, 0.6)';
        this.element.style.border = '1px solid rgba(255, 255, 255, 0.2)';
        this.element.style.borderRadius = '4px';
        this.element.style.color = '#fff';
        this.element.style.fontSize = '12px';
        this.element.style.fontFamily = 'var(--font-mono, monospace)';
        this.element.style.opacity = '0';
        this.element.style.transition = 'opacity 0.2s ease, transform 0.1s ease';
        this.element.style.transform = 'translate(-50%, -100%) translateY(-10px)';
        this.element.style.zIndex = '100';
        this.element.style.backdropFilter = 'blur(4px)';
        
        document.body.appendChild(this.element);
    }

    updatePosition(x, y) {
        this.element.style.left = `${x}px`;
        this.element.style.top = `${y}px`;
    }

    show(text) {
        this.element.textContent = text;
        this.element.style.opacity = '1';
    }

    hide() {
        this.element.style.opacity = '0';
    }
}
