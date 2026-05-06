/**
 * 烟花效果模块
 * 提供炫酷的烟花动画效果
 */

class FireworksManager {
    constructor() {
        this.container = null;
        this.particles = [];
        this.animationId = null;
        this.isPlaying = false;
    }

    /**
     * 初始化烟花管理器
     */
    init() {
        this.container = document.getElementById('fireworks-container');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'fireworks-container';
            this.container.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 9999;
                overflow: hidden;
            `;
            document.body.appendChild(this.container);
        }
    }

    /**
     * 播放烟花效果
     */
    play() {
        if (this.isPlaying) return;

        this.isPlaying = true;
        this.init();

        // 创建多个烟花
        for (let i = 0; i < 8; i++) {
            setTimeout(() => {
                this.createFirework();
            }, i * 300);
        }

        // 清理烟花效果
        setTimeout(() => {
            this.stop();
        }, 5000);
    }

    /**
     * 创建单个烟花
     */
    createFirework() {
        const firework = new Firework(this.container);
        this.particles.push(firework);

        if (!this.animationId) {
            this.animate();
        }
    }

    /**
     * 动画循环
     */
    animate() {
        this.update();

        if (this.particles.length > 0) {
            this.animationId = requestAnimationFrame(() => this.animate());
        } else {
            this.animationId = null;
        }
    }

    /**
     * 更新所有粒子
     */
    update() {
        this.particles = this.particles.filter(particle => {
            particle.update();
            return particle.isAlive();
        });

        // 清理已死亡的粒子DOM元素
        this.particles.forEach(particle => {
            if (!particle.isAlive() && particle.element && particle.element.parentNode) {
                particle.element.parentNode.removeChild(particle.element);
            }
        });
    }

    /**
     * 停止烟花效果
     */
    stop() {
        this.isPlaying = false;

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        // 清理所有粒子
        this.particles.forEach(particle => {
            if (particle.element && particle.element.parentNode) {
                particle.element.parentNode.removeChild(particle.element);
            }
        });

        this.particles = [];

        // 清理容器
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

/**
 * 单个烟花类
 */
class Firework {
    constructor(container) {
        this.container = container;
        this.particles = [];
        this.colors = [
            '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4',
            '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd',
            '#00d2d3', '#ff9f43', '#ee5a24', '#0abde3'
        ];

        this.createExplosion();
    }

    /**
     * 创建爆炸效果
     */
    createExplosion() {
        const centerX = Math.random() * window.innerWidth;
        const centerY = Math.random() * (window.innerHeight * 0.6) + (window.innerHeight * 0.2);
        const particleCount = 25 + Math.random() * 15;
        const color = this.colors[Math.floor(Math.random() * this.colors.length)];

        for (let i = 0; i < particleCount; i++) {
            const particle = new Particle(
                centerX,
                centerY,
                color,
                this.container
            );
            this.particles.push(particle);
        }
    }

    /**
     * 更新烟花
     */
    update() {
        this.particles.forEach(particle => particle.update());
        this.particles = this.particles.filter(particle => particle.isAlive());
    }

    /**
     * 检查烟花是否还活跃
     */
    isAlive() {
        return this.particles.length > 0;
    }
}

/**
 * 粒子类
 */
class Particle {
    constructor(x, y, color, container) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.container = container;
        this.life = 1.0;
        this.decay = 0.015 + Math.random() * 0.01;
        this.velocity = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8
        };
        this.gravity = 0.1;
        this.size = 3 + Math.random() * 3;

        this.createElement();
    }

    /**
     * 创建粒子DOM元素
     */
    createElement() {
        this.element = document.createElement('div');
        this.element.style.cssText = `
            position: absolute;
            width: ${this.size}px;
            height: ${this.size}px;
            background: ${this.color};
            border-radius: 50%;
            pointer-events: none;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 ${this.size * 2}px ${this.color};
        `;

        this.updatePosition();
        this.container.appendChild(this.element);
    }

    /**
     * 更新粒子位置
     */
    update() {
        // 更新速度
        this.velocity.y += this.gravity;

        // 更新位置
        this.x += this.velocity.x;
        this.y += this.velocity.y;

        // 更新生命周期
        this.life -= this.decay;

        // 更新视觉效果
        this.updatePosition();
        this.updateAppearance();
    }

    /**
     * 更新粒子位置
     */
    updatePosition() {
        if (this.element) {
            this.element.style.left = this.x + 'px';
            this.element.style.top = this.y + 'px';
        }
    }

    /**
     * 更新粒子外观
     */
    updateAppearance() {
        if (this.element) {
            const opacity = Math.max(0, this.life);
            const scale = Math.max(0, this.life);

            this.element.style.opacity = opacity;
            this.element.style.transform = `translate(-50%, -50%) scale(${scale})`;

            // 添加闪烁效果
            if (Math.random() < 0.1) {
                this.element.style.boxShadow = `0 0 ${this.size * 4}px ${this.color}`;
            } else {
                this.element.style.boxShadow = `0 0 ${this.size * 2}px ${this.color}`;
            }
        }
    }

    /**
     * 检查粒子是否还活跃
     */
    isAlive() {
        return this.life > 0;
    }
}

/**
 * 创建炫酷的庆祝效果
 */
function createCelebrationEffect() {
    const container = document.getElementById('fireworks-container');
    if (!container) return;

    // 创建多个烟花序列
    const sequences = [
        { delay: 0, count: 3 },
        { delay: 500, count: 5 },
        { delay: 1000, count: 4 },
        { delay: 1500, count: 6 }
    ];

    sequences.forEach(sequence => {
        setTimeout(() => {
            for (let i = 0; i < sequence.count; i++) {
                setTimeout(() => {
                    const firework = new Firework(container);
                }, i * 100);
            }
        }, sequence.delay);
    });

    // 添加文字庆祝效果
    setTimeout(() => {
        createCelebrationText();
    }, 800);
}

/**
 * 创建庆祝文字效果
 */
function createCelebrationText() {
    const texts = ['🎉', '✨', '🎊', '🌟', '💫', '⭐'];
    const container = document.getElementById('fireworks-container');

    for (let i = 0; i < 12; i++) {
        setTimeout(() => {
            const text = document.createElement('div');
            text.textContent = texts[Math.floor(Math.random() * texts.length)];
            text.style.cssText = `
                position: absolute;
                font-size: ${20 + Math.random() * 20}px;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                pointer-events: none;
                animation: floatUp 2s ease-out forwards;
                z-index: 10000;
            `;

            container.appendChild(text);

            // 清理文字元素
            setTimeout(() => {
                if (container.contains(text)) {
                    container.removeChild(text);
                }
            }, 2000);
        }, i * 100);
    }
}

// 添加浮动动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes floatUp {
        0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
        }
        100% {
            transform: translateY(-100px) rotate(360deg);
            opacity: 0;
        }
    }

    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 导出全局函数
window.createCelebrationEffect = createCelebrationEffect;
window.FireworksManager = FireworksManager;