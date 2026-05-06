/**
 * UI管理模块
 * 负责用户界面的交互和更新
 */

class UIManager {
    constructor(dataManager) {
        this.dataManager = dataManager;
        this.currentWeekStart = this.dataManager.getWeekStart();
        this.modals = {};
        this.init();
    }

    /**
     * 初始化UI管理器
     */
    init() {
        this.initializeModals();
        this.bindEvents();
        this.updateCurrentDate();
        this.renderWeekView();
        this.updateStats();
        this.checkWeeklyReminder();
    }

    /**
     * 初始化模态框
     */
    initializeModals() {
        this.modals = {
            task: document.getElementById('task-modal'),
            batch: document.getElementById('batch-modal'),
            periodic: document.getElementById('periodic-modal'),
            reminder: document.getElementById('reminder-modal')
        };

        // 绑定模态框关闭事件
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => this.closeAllModals());
        });

        document.querySelectorAll('.cancel-btn').forEach(cancelBtn => {
            cancelBtn.addEventListener('click', () => this.closeAllModals());
        });

        // 点击模态框背景关闭
        Object.values(this.modals).forEach(modal => {
            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.closeAllModals();
                    }
                });
            }
        });
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 任务操作按钮
        document.getElementById('add-task-btn')?.addEventListener('click', () => {
            this.openModal('task');
        });

        document.getElementById('batch-add-btn')?.addEventListener('click', () => {
            this.openModal('batch');
        });

        document.getElementById('periodic-add-btn')?.addEventListener('click', () => {
            this.openModal('periodic');
        });

        document.getElementById('export-btn')?.addEventListener('click', () => {
            this.dataManager.exportData();
        });

        document.getElementById('import-btn')?.addEventListener('click', () => {
            this.openImportDialog();
        });

        document.getElementById('import-file')?.addEventListener('change', (e) => {
            this.handleImportFile(e);
        });

        // 周导航按钮
        document.getElementById('prev-week')?.addEventListener('click', () => {
            this.navigateWeek(-1);
        });

        document.getElementById('next-week')?.addEventListener('click', () => {
            this.navigateWeek(1);
        });

        // 表单提交事件
        document.getElementById('task-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleTaskSubmit();
        });

        document.getElementById('batch-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleBatchSubmit();
        });

        document.getElementById('periodic-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePeriodicSubmit();
        });

        // 提醒模态框按钮
        document.getElementById('add-week-tasks')?.addEventListener('click', () => {
            this.closeModal('reminder');
            this.openModal('task');
        });

        document.getElementById('dismiss-reminder')?.addEventListener('click', () => {
            this.closeModal('reminder');
        });

        // 键盘事件
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }

            // 键盘快捷键
            if (e.ctrlKey) {
                switch (e.key) {
                    case 'n':
                        e.preventDefault();
                        this.openModal('task');
                        break;
                    case 'b':
                        e.preventDefault();
                        this.openModal('batch');
                        break;
                    case 'p':
                        e.preventDefault();
                        this.openModal('periodic');
                        break;
                    case 'e':
                        e.preventDefault();
                        this.dataManager.exportData();
                        break;
                    case 'i':
                        e.preventDefault();
                        this.openImportDialog();
                        break;
                }
            }
        });
    }

    /**
     * 打开模态框
     */
    openModal(modalName) {
        const modal = this.modals[modalName];
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';

            // 设置默认值
            if (modalName === 'task') {
                this.setupTaskModal();
            } else if (modalName === 'batch') {
                this.setupBatchModal();
            } else if (modalName === 'periodic') {
                this.setupPeriodicModal();
            }
        }
    }

    /**
     * 关闭模态框
     */
    closeModal(modalName) {
        const modal = this.modals[modalName];
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    /**
     * 关闭所有模态框
     */
    closeAllModals() {
        Object.keys(this.modals).forEach(key => {
            this.closeModal(key);
        });
    }

    /**
     * 设置任务模态框默认值
     */
    setupTaskModal() {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const deadlineInput = document.getElementById('task-deadline');
        if (deadlineInput) {
            deadlineInput.value = this.formatDateTimeLocal(tomorrow);
        }

        document.getElementById('task-title').value = '';
        document.getElementById('task-description').value = '';
        document.getElementById('task-priority').value = 'medium';
    }

    /**
     * 设置批量任务模态框默认值
     */
    setupBatchModal() {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const deadlineInput = document.getElementById('batch-deadline');
        if (deadlineInput) {
            deadlineInput.value = this.formatDateTimeLocal(tomorrow);
        }

        document.getElementById('batch-tasks').value = '';
    }

    /**
     * 设置周期任务模态框默认值
     */
    setupPeriodicModal() {
        const today = new Date();

        document.getElementById('periodic-start').value = this.formatDate(today);
        document.getElementById('periodic-title').value = '';
        document.getElementById('periodic-description').value = '';
        document.getElementById('periodic-type').value = 'daily';
        document.getElementById('periodic-end').value = '';

        // 重置自定义选择
        document.getElementById('custom-days-group').style.display = 'none';
        document.querySelectorAll('.day-selector input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
        });

        // 绑定周期类型变化事件
        this.bindPeriodicTypeChange();

        // 绑定自定义选择事件
        this.bindCustomDaySelection();
    }

    /**
     * 绑定周期类型变化事件
     */
    bindPeriodicTypeChange() {
        const periodicTypeSelect = document.getElementById('periodic-type');
        const customDaysGroup = document.getElementById('custom-days-group');

        periodicTypeSelect.addEventListener('change', (e) => {
            if (e.target.value === 'custom') {
                customDaysGroup.style.display = 'block';
            } else {
                customDaysGroup.style.display = 'none';
            }
        });
    }

    /**
     * 绑定自定义日期选择事件
     */
    bindCustomDaySelection() {
        document.querySelectorAll('.day-selector input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const label = e.target.closest('label');
                if (e.target.checked) {
                    label.classList.add('checked');
                } else {
                    label.classList.remove('checked');
                }
            });
        });
    }

    /**
     * 处理任务提交
     */
    handleTaskSubmit() {
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        const priority = document.getElementById('task-priority').value;
        const deadline = document.getElementById('task-deadline').value;

        if (!title) {
            this.showNotification('请输入任务标题', 'error');
            return;
        }

        if (!deadline) {
            this.showNotification('请选择截止时间', 'error');
            return;
        }

        const task = this.dataManager.addTask({
            title,
            description,
            priority,
            deadline
        });

        this.closeModal('task');
        this.renderWeekView();
        this.updateStats();
        this.showNotification('任务添加成功！', 'success');
    }

    /**
     * 处理批量任务提交
     */
    handleBatchSubmit() {
        const tasksText = document.getElementById('batch-tasks').value.trim();
        const deadline = document.getElementById('batch-deadline').value;

        if (!tasksText) {
            this.showNotification('请输入任务列表', 'error');
            return;
        }

        if (!deadline) {
            this.showNotification('请选择截止时间', 'error');
            return;
        }

        const taskList = tasksText.split('\n').filter(line => line.trim());

        if (taskList.length === 0) {
            this.showNotification('请输入有效的任务', 'error');
            return;
        }

        this.dataManager.addBatchTasks(taskList, deadline);

        this.closeModal('batch');
        this.renderWeekView();
        this.updateStats();
        this.showNotification(`成功添加 ${taskList.length} 个任务！`, 'success');
    }

    /**
     * 处理周期任务提交
     */
    handlePeriodicSubmit() {
        const title = document.getElementById('periodic-title').value.trim();
        const description = document.getElementById('periodic-description').value.trim();
        const periodicType = document.getElementById('periodic-type').value;
        const startDate = document.getElementById('periodic-start').value;
        const endDate = document.getElementById('periodic-end').value;

        if (!title) {
            this.showNotification('请输入任务标题', 'error');
            return;
        }

        if (!startDate) {
            this.showNotification('请选择开始日期', 'error');
            return;
        }

        // 处理自定义周期任务
        let periodicConfig = {};
        if (periodicType === 'custom') {
            const selectedDays = [];
            document.querySelectorAll('.day-selector input[type="checkbox"]:checked').forEach(checkbox => {
                selectedDays.push(parseInt(checkbox.value));
            });

            if (selectedDays.length === 0) {
                this.showNotification('请至少选择一个星期几', 'error');
                return;
            }

            periodicConfig = {
                selectedDays: selectedDays
            };
        }

        const addedTasks = this.dataManager.createPeriodicTask({
            title,
            description,
            periodicType,
            startDate,
            endDate,
            priority: 'medium',
            periodicConfig: periodicConfig
        });

        this.closeModal('periodic');
        this.renderWeekView();
        this.updateStats();
        this.showNotification(`成功创建 ${addedTasks.length} 个周期任务！`, 'success');
    }

    /**
     * 渲染周视图
     */
    renderWeekView() {
        const weekGrid = document.getElementById('week-grid');
        if (!weekGrid) return;

        const startDate = new Date(this.currentWeekStart);
        const weekDays = [];

        // 生成一周的日期
        for (let i = 0; i < 7; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            weekDays.push(date);
        }

        // 更新周标题
        const weekEnd = new Date(startDate);
        weekEnd.setDate(startDate.getDate() + 6);
        document.getElementById('week-title').textContent =
            `${this.formatDate(startDate)} - ${this.formatDate(weekEnd)}`;

        // 渲染每日列
        weekGrid.innerHTML = '';
        weekDays.forEach(date => {
            const dayColumn = this.renderDayColumn(date);
            weekGrid.appendChild(dayColumn);
        });
    }

    /**
     * 渲染单日任务列
     */
    renderDayColumn(date) {
        const column = document.createElement('div');
        column.className = 'day-column';

        const today = new Date();
        const isToday = this.dataManager.formatDate(date) === this.dataManager.formatDate(today);
        if (isToday) {
            column.classList.add('today');
        }

        // 日期头部
        const header = document.createElement('div');
        header.className = 'day-header';

        const dayName = document.createElement('div');
        dayName.className = 'day-name';
        dayName.textContent = this.dataManager.getFriendlyDateName(date);

        const dayDate = document.createElement('div');
        dayDate.className = 'day-date';
        dayDate.textContent = this.formatDate(date);

        header.appendChild(dayName);
        header.appendChild(dayDate);

        // 任务列表
        const taskList = document.createElement('div');
        taskList.className = 'task-list';

        const tasks = this.dataManager.getTasksByDate(date);
        tasks.forEach(task => {
            const taskItem = this.renderTaskItem(task);
            taskList.appendChild(taskItem);
        });

        column.appendChild(header);
        column.appendChild(taskList);

        return column;
    }

    /**
     * 渲染任务项
     */
    renderTaskItem(task) {
        const taskItem = document.createElement('div');
        taskItem.className = 'task-item';
        taskItem.dataset.taskId = task.id;

        if (task.completed) {
            taskItem.classList.add('completed');
        }

        if (task.overdue) {
            taskItem.classList.add('overdue');
        }

        taskItem.classList.add(`${task.priority}-priority`);

        // 任务标题
        const title = document.createElement('div');
        title.className = 'task-title';
        title.textContent = task.title;

        // 任务描述
        const description = document.createElement('div');
        description.className = 'task-description';
        description.textContent = task.description;

        // 任务元信息
        const meta = document.createElement('div');
        meta.className = 'task-meta';

        const timeInfo = document.createElement('span');
        const deadline = new Date(task.deadline);
        timeInfo.textContent = this.formatTime(deadline);

        if (task.overdue) {
            const overdueInfo = document.createElement('span');
            overdueInfo.className = 'task-overdue';
            overdueInfo.textContent = `延期${task.overdueDays}天`;
            timeInfo.appendChild(overdueInfo);
        }

        if (task.isStarted) {
            const startInfo = document.createElement('span');
            startInfo.className = 'task-started';
            startInfo.textContent = ' ⭐ 开始';
            timeInfo.appendChild(startInfo);
        }

        // 任务操作按钮
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const completeBtn = document.createElement('button');
        completeBtn.className = 'task-action-btn';
        completeBtn.innerHTML = task.completed ? '↶' : '✓';
        completeBtn.title = task.completed ? '标记为未完成' : '标记为完成';
        completeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleTaskComplete(task.id);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'task-action-btn';
        deleteBtn.innerHTML = '✕';
        deleteBtn.title = '删除任务';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteTask(task.id);
        });

        actions.appendChild(completeBtn);
        actions.appendChild(deleteBtn);

        meta.appendChild(timeInfo);
        meta.appendChild(actions);

        taskItem.appendChild(title);
        if (task.description) {
            taskItem.appendChild(description);
        }
        taskItem.appendChild(meta);

        return taskItem;
    }

    /**
     * 切换任务完成状态
     */
    toggleTaskComplete(taskId) {
        const task = this.dataManager.tasks.find(t => t.id === taskId);
        if (task) {
            this.dataManager.updateTask(taskId, { completed: !task.completed });
            this.renderWeekView();
            this.updateStats();

            // 检查是否所有任务都已完成
            const stats = this.dataManager.getTodayStats();
            if (stats.allCompleted && !task.completed) {
                this.playFireworks();
            }
        }
    }

    /**
     * 删除任务
     */
    deleteTask(taskId) {
        if (confirm('确定要删除这个任务吗？')) {
            this.dataManager.deleteTask(taskId);
            this.renderWeekView();
            this.updateStats();
            this.showNotification('任务已删除', 'success');
        }
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        const stats = this.dataManager.getTodayStats();

        document.getElementById('today-total').textContent = stats.total;
        document.getElementById('today-completed').textContent = stats.completed;
        document.getElementById('today-overdue').textContent = stats.overdue;
        document.getElementById('completion-rate').textContent = `${stats.completionRate}%`;
    }

    /**
     * 导航到上一周/下一周
     */
    navigateWeek(direction) {
        this.currentWeekStart.setDate(this.currentWeekStart.getDate() + (direction * 7));
        this.renderWeekView();
    }

    /**
     * 更新当前日期显示
     */
    updateCurrentDate() {
        const now = new Date();
        const dateOptions = {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        };

        document.getElementById('current-date').textContent =
            now.toLocaleDateString('zh-CN', dateOptions);

        const weekStart = this.dataManager.getWeekStart();
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        document.getElementById('current-week').textContent =
            `本周: ${this.formatDate(weekStart)} - ${this.formatDate(weekEnd)}`;
    }

    /**
     * 检查周任务提醒
     */
    checkWeeklyReminder() {
        if (this.dataManager.shouldShowWeeklyReminder()) {
            setTimeout(() => {
                this.openModal('reminder');
            }, 1000);
        }
    }

    /**
     * 播放烟花效果
     */
    playFireworks() {
        if (this.dataManager.settings.notificationSettings.completionSound) {
            // 创建烟花效果
            const container = document.getElementById('fireworks-container');
            if (container) {
                for (let i = 0; i < 10; i++) {
                    setTimeout(() => {
                        this.createFirework(container);
                    }, i * 200);
                }
            }

            // 播放完成音效（如果浏览器支持）
            try {
                const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
                audio.volume = 0.3;
                audio.play().catch(e => console.log('无法播放音效:', e));
            } catch (e) {
                console.log('音效播放失败:', e);
            }

            this.showNotification('🎉 恭喜！今日所有任务已完成！', 'success');
        }
    }

    /**
     * 创建单个烟花效果
     */
    createFirework(container) {
        const firework = document.createElement('div');
        firework.className = 'firework';

        // 随机位置和颜色
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3', '#54a0ff'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        firework.style.left = Math.random() * 100 + '%';
        firework.style.top = Math.random() * 100 + '%';
        firework.style.backgroundColor = randomColor;
        firework.style.boxShadow = `0 0 10px ${randomColor}`;

        container.appendChild(firework);

        // 清理烟花元素
        setTimeout(() => {
            if (container.contains(firework)) {
                container.removeChild(firework);
            }
        }, 1500);
    }

    /**
     * 显示通知消息
     */
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // 添加样式
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            background: ${type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : '#4299e1'};
            color: white;
            font-weight: 600;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        // 自动移除通知
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.style.animation = 'slideOut 0.3s ease-in forwards';
                setTimeout(() => {
                    if (document.body.contains(notification)) {
                        document.body.removeChild(notification);
                    }
                }, 300);
            }
        }, 3000);
    }

    /**
     * 工具方法
     */

    /**
     * 格式化日期为 YYYY-MM-DD
     */
    formatDate(date) {
        return this.dataManager.formatDate(date);
    }

    /**
     * 格式化时间为 HH:MM
     */
    formatTime(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    /**
     * 格式化为日期时间本地格式
     */
    formatDateTimeLocal(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    /**
     * 打开导入对话框
     */
    openImportDialog() {
        const importFile = document.getElementById('import-file');
        if (importFile) {
            importFile.click();
        }
    }

    /**
     * 处理导入文件
     */
    async handleImportFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.name.endsWith('.json')) {
            this.showNotification('请选择JSON格式的文件', 'error');
            return;
        }

        try {
            const importedCount = await this.dataManager.importData(file);
            this.renderWeekView();
            this.updateStats();
            this.showNotification(`成功导入 ${importedCount} 个任务！`, 'success');
        } catch (error) {
            this.showNotification('导入失败：' + error.message, 'error');
        }

        // 清空文件输入
        event.target.value = '';
    }
}