/**
 * 主程序入口
 * 初始化并启动待办事项应用
 */

class TodoApp {
    constructor() {
        this.dataManager = null;
        this.uiManager = null;
        this.fireworksManager = null;
        this.isInitialized = false;
    }

    /**
     * 初始化应用
     */
    async init() {
        try {
            console.log('正在初始化待办事项应用...');

            // 显示加载状态
            this.showLoading();

            // 初始化数据管理器
            this.dataManager = new DataManager();
            await this.waitForDataManager();

            // 初始化UI管理器
            this.uiManager = new UIManager(this.dataManager);

            // 初始化烟花管理器
            this.fireworksManager = new FireworksManager();
            this.fireworksManager.init();

            // 绑定全局事件
            this.bindGlobalEvents();

            // 隐藏加载状态
            this.hideLoading();

            this.isInitialized = true;
            console.log('应用初始化完成！');

            // 显示欢迎消息
            this.showWelcomeMessage();

        } catch (error) {
            console.error('应用初始化失败:', error);
            this.showError('应用初始化失败，请刷新页面重试');
        }
    }

    /**
     * 等待数据管理器初始化完成
     */
    waitForDataManager() {
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                if (this.dataManager && this.dataManager.tasks !== undefined) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);
        });
    }

    /**
     * 绑定全局事件
     */
    bindGlobalEvents() {
        // 页面卸载时保存数据
        window.addEventListener('beforeunload', () => {
            if (this.dataManager) {
                this.dataManager.saveData();
            }
        });

        // 页面可见性变化时检查数据
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // 页面隐藏时保存数据
                if (this.dataManager) {
                    this.dataManager.saveData();
                }
            } else {
                // 页面重新显示时刷新数据
                if (this.uiManager) {
                    this.uiManager.updateStats();
                    this.uiManager.renderWeekView();
                }
            }
        });

        // 窗口大小变化时调整UI
        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (this.uiManager) {
                    this.uiManager.renderWeekView();
                }
            }, 250);
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            // Ctrl+N 新建任务
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                if (this.uiManager) {
                    this.uiManager.openModal('task');
                }
            }

            // Ctrl+B 批量新建
            if (e.ctrlKey && e.key === 'b') {
                e.preventDefault();
                if (this.uiManager) {
                    this.uiManager.openModal('batch');
                }
            }

            // Ctrl+P 周期任务
            if (e.ctrlKey && e.key === 'p') {
                e.preventDefault();
                if (this.uiManager) {
                    this.uiManager.openModal('periodic');
                }
            }

            // Ctrl+E 导出数据
            if (e.ctrlKey && e.key === 'e') {
                e.preventDefault();
                if (this.dataManager) {
                    this.dataManager.exportData();
                }
            }
        });
    }

    /**
     * 显示加载状态
     */
    showLoading() {
        const loadingDiv = document.createElement('div');
        loadingDiv.id = 'app-loading';
        loadingDiv.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            color: white;
            font-size: 1.2em;
        `;

        loadingDiv.innerHTML = `
            <div style="text-align: center;">
                <div class="loading" style="margin-bottom: 20px;"></div>
                <div>正在加载待办事项应用...</div>
            </div>
        `;

        document.body.appendChild(loadingDiv);
    }

    /**
     * 隐藏加载状态
     */
    hideLoading() {
        const loadingDiv = document.getElementById('app-loading');
        if (loadingDiv) {
            loadingDiv.style.opacity = '0';
            loadingDiv.style.transition = 'opacity 0.3s ease-out';
            setTimeout(() => {
                if (loadingDiv.parentNode) {
                    loadingDiv.parentNode.removeChild(loadingDiv);
                }
            }, 300);
        }
    }

    /**
     * 显示欢迎消息
     */
    showWelcomeMessage() {
        const today = new Date();
        const todayTasks = this.dataManager.getTasksByDate(today);

        let message = '欢迎使用智能待办事项管理！';

        if (todayTasks.length === 0) {
            message += ' 今天还没有任务，点击"新建任务"开始添加吧！';
        } else {
            const completed = todayTasks.filter(task => task.completed).length;
            message += ` 今天有 ${todayTasks.length} 个任务，已完成 ${completed} 个。`;
        }

        // 只在首次访问时显示
        if (!this.dataManager.settings.lastVisitDate) {
            setTimeout(() => {
                this.uiManager.showNotification(message, 'info');
            }, 2000);
        }
    }

    /**
     * 显示错误消息
     */
    showError(message) {
        if (this.uiManager) {
            this.uiManager.showNotification(message, 'error');
        } else {
            alert(message);
        }
    }
}

// 启动应用
let app;

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', () => {
    app = new TodoApp();
    app.init();
});

// 导出全局变量
window.todoApp = app;