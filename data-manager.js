/**
 * 数据管理模块
 * 负责任务的本地存储、读取、更新和删除
 * 使用 localStorage 实现真正的本地数据存储
 */

class DataManager {
    constructor() {
        this.storageKey = 'todo_app_data';
        this.tasks = [];
        this.settings = {
            lastVisitDate: null,
            notificationSettings: {
                weeklyReminder: true,
                completionSound: true
            }
        };
        this.init();
    }

    /**
     * 初始化数据管理器
     */
    async init() {
        await this.loadData();
        this.checkOverdueTasks();
        this.updateLastVisitDate();
    }

    /**
     * 从 localStorage 加载数据
     */
    async loadData() {
        try {
            const storedData = localStorage.getItem(this.storageKey);
            if (storedData) {
                const data = JSON.parse(storedData);
                this.tasks = data.tasks || [];
                this.settings = { ...this.settings, ...data.settings };
                console.log('数据加载成功');
            } else {
                console.log('未找到存储数据，使用默认数据');
                this.tasks = [];
            }
        } catch (error) {
            console.log('加载数据失败，使用默认数据:', error);
            this.tasks = [];
        }
    }

    /**
     * 保存数据到 localStorage
     */
    async saveData() {
        try {
            const data = {
                tasks: this.tasks,
                settings: this.settings,
                lastModified: new Date().toISOString()
            };

            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('数据保存成功');
            return true;
        } catch (error) {
            console.error('保存数据失败:', error);
            return false;
        }
    }

    /**
     * 导出数据到文件（用户手动触发）
     */
    exportData(startDate = null, endDate = null) {
        let exportTasks = [...this.tasks];

        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);

            exportTasks = this.tasks.filter(task => {
                const taskDate = new Date(task.deadline);
                return taskDate >= start && taskDate <= end;
            });
        }

        const exportData = {
            exportDate: new Date().toISOString(),
            period: startDate && endDate ? { startDate, endDate } : 'all',
            tasks: exportTasks,
            stats: this.generateStats(exportTasks)
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tasks-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('数据导出成功！', 'success');
    }

    /**
     * 导入数据（从文件）
     */
    importData(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);

                    if (data.tasks && Array.isArray(data.tasks)) {
                        // 合并数据而不是完全替换
                        const existingIds = new Set(this.tasks.map(t => t.id));
                        const newTasks = data.tasks.filter(task => !existingIds.has(task.id));

                        this.tasks = [...this.tasks, ...newTasks];

                        if (data.settings) {
                            this.settings = { ...this.settings, ...data.settings };
                        }

                        this.saveData();
                        this.showNotification(`成功导入 ${newTasks.length} 个任务`, 'success');
                        resolve(newTasks.length);
                    } else {
                        reject(new Error('无效的数据格式'));
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.readAsText(file);
        });
    }

    /**
     * 更新最后访问日期
     */
    updateLastVisitDate() {
        const today = this.formatDate(new Date());
        this.settings.lastVisitDate = today;
        this.saveData();
    }

    /**
     * 检查并处理延期任务
     */
    checkOverdueTasks() {
        const today = new Date();
        const todayStr = this.formatDate(today);
        let hasOverdueTasks = false;

        this.tasks.forEach(task => {
            const deadline = new Date(task.deadline);
            const deadlineStr = this.formatDate(deadline);

            if (!task.completed && deadlineStr < todayStr) {
                task.overdue = true;
                task.overdueDays = this.calculateDaysDifference(deadline, today);
                hasOverdueTasks = true;
            } else if (deadlineStr === todayStr) {
                task.overdue = false;
                task.overdueDays = 0;
            }
        });

        if (hasOverdueTasks) {
            this.saveData();
        }
    }

    /**
     * 添加新任务
     */
    addTask(taskData) {
        const task = {
            id: this.generateId(),
            title: taskData.title,
            description: taskData.description || '',
            priority: taskData.priority || 'medium',
            deadline: taskData.deadline,
            createdAt: new Date().toISOString(),
            completed: false,
            completedAt: null,
            isPeriodic: taskData.isPeriodic || false,
            periodicType: taskData.periodicType || null,
            periodicConfig: taskData.periodicConfig || null,
            overdue: false,
            overdueDays: 0,
            isStarted: this.isTaskStarted(taskData.deadline)
        };

        this.tasks.push(task);
        this.saveData();
        return task;
    }

    /**
     * 批量添加任务
     */
    addBatchTasks(taskList, deadline) {
        const addedTasks = [];

        taskList.forEach(title => {
            if (title.trim()) {
                const task = this.addTask({
                    title: title.trim(),
                    deadline: deadline,
                    priority: 'medium'
                });
                addedTasks.push(task);
            }
        });

        return addedTasks;
    }

    /**
     * 创建周期任务
     */
    createPeriodicTask(taskData) {
        const startDate = new Date(taskData.startDate);
        const endDate = taskData.endDate ? new Date(taskData.endDate) : null;
        const periodicType = taskData.periodicType;
        const periodicConfig = taskData.periodicConfig || {};
        const addedTasks = [];

        if (periodicType === 'custom') {
            // 自定义周期任务（如指定周几）
            return this.createCustomPeriodicTask(taskData);
        }

        let currentDate = new Date(startDate);

        while (!endDate || currentDate <= endDate) {
            const task = this.addTask({
                title: taskData.title,
                description: taskData.description,
                priority: taskData.priority || 'medium',
                deadline: currentDate.toISOString(),
                isPeriodic: true,
                periodicType: periodicType,
                periodicConfig: periodicConfig
            });

            addedTasks.push(task);

            // 根据周期类型增加日期
            switch (periodicType) {
                case 'daily':
                    currentDate.setDate(currentDate.getDate() + 1);
                    break;
                case 'weekly':
                    currentDate.setDate(currentDate.getDate() + 7);
                    break;
                case 'monthly':
                    currentDate.setMonth(currentDate.getMonth() + 1);
                    break;
                default:
                    return addedTasks; // 未知类型，只创建一个任务
            }
        }

        return addedTasks;
    }

    /**
     * 创建自定义周期任务（指定周几）
     */
    createCustomPeriodicTask(taskData) {
        const startDate = new Date(taskData.startDate);
        const endDate = taskData.endDate ? new Date(taskData.endDate) : null;
        const selectedDays = taskData.periodicConfig.selectedDays || []; // [1,2,3] 表示周一、二、三
        const addedTasks = [];

        if (selectedDays.length === 0) {
            return addedTasks;
        }

        let currentDate = new Date(startDate);

        while (!endDate || currentDate <= endDate) {
            const dayOfWeek = currentDate.getDay() === 0 ? 7 : currentDate.getDay(); // 转换为1-7，1=周一

            if (selectedDays.includes(dayOfWeek)) {
                const task = this.addTask({
                    title: taskData.title,
                    description: taskData.description,
                    priority: taskData.priority || 'medium',
                    deadline: new Date(currentDate).toISOString(),
                    isPeriodic: true,
                    periodicType: 'custom',
                    periodicConfig: taskData.periodicConfig
                });

                addedTasks.push(task);
            }

            currentDate.setDate(currentDate.getDate() + 1);
        }

        return addedTasks;
    }

    /**
     * 更新任务状态
     */
    updateTask(taskId, updates) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = { ...this.tasks[taskIndex], ...updates };

            if (updates.completed) {
                this.tasks[taskIndex].completedAt = new Date().toISOString();
            } else {
                this.tasks[taskIndex].completedAt = null;
            }

            this.saveData();
            return this.tasks[taskIndex];
        }
        return null;
    }

    /**
     * 删除任务
     */
    deleteTask(taskId) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            this.tasks.splice(taskIndex, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * 获取指定日期的任务
     */
    getTasksByDate(date) {
        const dateStr = this.formatDate(date);
        return this.tasks.filter(task => {
            const taskDate = this.formatDate(new Date(task.deadline));
            return taskDate === dateStr;
        });
    }

    /**
     * 获取本周任务
     */
    getWeekTasks(startDate) {
        const start = new Date(startDate);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);

        return this.tasks.filter(task => {
            const taskDate = new Date(task.deadline);
            return taskDate >= start && taskDate <= end;
        });
    }

    /**
     * 获取今日统计信息
     */
    getTodayStats() {
        const today = new Date();
        const todayStr = this.formatDate(today);

        const todayTasks = this.getTasksByDate(today);
        const completed = todayTasks.filter(task => task.completed).length;
        const overdue = todayTasks.filter(task => task.overdue).length;
        const total = todayTasks.length;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        return {
            total,
            completed,
            overdue,
            completionRate,
            allCompleted: total > 0 && completed === total
        };
    }

    /**
     * 检查是否需要显示周任务提醒
     */
    shouldShowWeeklyReminder() {
        const today = new Date();
        const dayOfWeek = today.getDay(); // 0 是周日

        if (dayOfWeek === 0 && this.settings.notificationSettings.weeklyReminder) {
            const todayStr = this.formatDate(today);
            return this.settings.lastVisitDate !== todayStr;
        }

        return false;
    }

    /**
     * 生成统计数据
     */
    generateStats(tasks) {
        const total = tasks.length;
        const completed = tasks.filter(task => task.completed).length;
        const overdue = tasks.filter(task => task.overdue).length;

        const priorityStats = {
            high: tasks.filter(task => task.priority === 'high').length,
            medium: tasks.filter(task => task.priority === 'medium').length,
            low: tasks.filter(task => task.priority === 'low').length
        };

        return {
            total,
            completed,
            overdue,
            completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
            priorityStats
        };
    }

    /**
     * 显示通知（用于数据管理内部通知）
     */
    showNotification(message, type) {
        // 创建一个简单的事件来通知UI层
        const event = new CustomEvent('dataNotification', {
            detail: { message, type }
        });
        document.dispatchEvent(event);
    }

    /**
     * 工具方法
     */

    /**
     * 生成唯一ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * 格式化日期为 YYYY-MM-DD
     */
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * 计算日期差异天数
     */
    calculateDaysDifference(date1, date2) {
        const timeDiff = date2.getTime() - date1.getTime();
        return Math.ceil(timeDiff / (1000 * 3600 * 24));
    }

    /**
     * 检查任务是否已经开始
     */
    isTaskStarted(deadline) {
        const today = new Date();
        const deadlineDate = new Date(deadline);
        const todayStr = this.formatDate(today);
        const deadlineStr = this.formatDate(deadlineDate);

        return todayStr === deadlineStr;
    }

    /**
     * 获取本周开始日期
     */
    getWeekStart(date = new Date()) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // 调整为周一开始
        return new Date(d.setDate(diff));
    }

    /**
     * 获取日期的友好显示名称
     */
    getFriendlyDateName(date) {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dateStr = this.formatDate(date);
        const todayStr = this.formatDate(today);
        const yesterdayStr = this.formatDate(yesterday);
        const tomorrowStr = this.formatDate(tomorrow);

        if (dateStr === todayStr) return '今天';
        if (dateStr === yesterdayStr) return '昨天';
        if (dateStr === tomorrowStr) return '明天';

        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        return weekdays[date.getDay()];
    }
}