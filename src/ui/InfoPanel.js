export class InfoPanel {
    constructor() {
        this.container = document.getElementById('ui-container');
        this.backdrop = document.createElement('div');
        this.backdrop.className = 'info-backdrop';

        this.panel = document.createElement('aside');
        this.panel.className = 'info-panel';
        this.panel.setAttribute('role', 'dialog');
        this.panel.setAttribute('aria-hidden', 'true');
        this.panel.innerHTML = `
            <header class="info-panel__header">
                <div class="info-panel__title">
                    <h2 class="info-panel__name" id="planet-name">Planet Name</h2>
                    <span class="type-badge" id="planet-type">天体</span>
                </div>
                <button class="close-btn" type="button" aria-label="关闭">×</button>
            </header>

            <div class="info-panel__body">
                <section class="info-section">
                    <h3 class="info-section__title">科普信息</h3>
                    <div class="info-text" id="planet-desc">Description goes here...</div>
                </section>

                <section class="info-section info-section--compact">
                    <h3 class="info-section__title">模拟参数</h3>
                    <dl class="facts-grid">
                        <div class="fact">
                            <dt>视觉半径</dt>
                            <dd id="fact-radius">—</dd>
                        </div>
                        <div class="fact">
                            <dt>轨道距离</dt>
                            <dd id="fact-distance">—</dd>
                        </div>
                        <div class="fact">
                            <dt>公转速度</dt>
                            <dd id="fact-speed">—</dd>
                        </div>
                        <div class="fact">
                            <dt>粒子数量</dt>
                            <dd id="fact-particles">—</dd>
                        </div>
                    </dl>
                </section>

                <p class="info-hint">提示：点击空白处或按 Esc 关闭</p>
            </div>
        `;

        this.container.appendChild(this.backdrop);
        this.container.appendChild(this.panel);

        this.nameEl = this.panel.querySelector('#planet-name');
        this.typeEl = this.panel.querySelector('#planet-type');
        this.descEl = this.panel.querySelector('#planet-desc');
        this.closeBtn = this.panel.querySelector('.close-btn');
        this.factRadiusEl = this.panel.querySelector('#fact-radius');
        this.factDistanceEl = this.panel.querySelector('#fact-distance');
        this.factSpeedEl = this.panel.querySelector('#fact-speed');
        this.factParticlesEl = this.panel.querySelector('#fact-particles');

        // 阻止 UI 事件冒泡到 window：避免触发场景的拾取/选中逻辑（在 UI 上操作不应“点到背后的天体”）。
        const stop = (event) => event.stopPropagation();
        this.panel.addEventListener('click', stop);
        this.panel.addEventListener('pointerdown', stop);
        this.panel.addEventListener('pointerup', stop);
        this.panel.addEventListener('pointermove', stop);

        this.closeBtn.addEventListener('click', () => this.hide());
        window.addEventListener('keydown', (event) => {
            if (!this.isActive()) return;
            if (event.key === 'Escape') this.hide();
        });
    }

    static getTypeLabel(type) {
        switch (type) {
            case 'star':
                return '恒星';
            case 'gas':
                return '气态巨行星';
            case 'ice':
                return '冰巨星';
            case 'rocky':
                return '类地行星';
            default:
                return '天体';
        }
    }

    static formatSimValue(value) {
        if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
        return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 }).format(value);
    }

    isActive() {
        return this.panel.classList.contains('active');
    }

    show(data) {
        this.nameEl.textContent = data.displayName || data.name || '未知天体';
        this.typeEl.textContent = InfoPanel.getTypeLabel(data.type);
        this.descEl.textContent = data.description || '暂无介绍。';

        this.panel.dataset.type = data.type || 'unknown';
        this.factRadiusEl.textContent = InfoPanel.formatSimValue(data.radius);
        this.factDistanceEl.textContent = InfoPanel.formatSimValue(data.distance);
        this.factSpeedEl.textContent = InfoPanel.formatSimValue(data.speed);
        this.factParticlesEl.textContent = InfoPanel.formatSimValue(data.particles);

        this.backdrop.classList.add('active');
        this.panel.classList.add('active');
        this.panel.setAttribute('aria-hidden', 'false');
        this.closeBtn.focus();
    }

    hide() {
        this.panel.classList.remove('active');
        this.backdrop.classList.remove('active');
        this.panel.setAttribute('aria-hidden', 'true');
    }
}
