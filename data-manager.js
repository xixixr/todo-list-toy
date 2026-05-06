/**
 * 数据管理模块
 * 负责任务的本地存储、读取、更新和删除
 */

class DataManager {
    constructor() {
        this.dataFile = 'tasks.json';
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
     * 从本地文件加载数据
     */
    async loadData() {
        try {
            const response = await fetch(this.dataFile);
            if (response.ok) {
                const data = await response.json();
                this.tasks = data.tasks || [];
                this.settings = { ...this.settings, ...data.settings };
                console.log('数据加载成功');
            } else {
                console.log('未找到数据文件，使用默认数据');
                this.tasks = [];
            }
        } catch (error) {
            console.log('加载数据失败，使用默认数据:', error);
            this.tasks = [];
        }
    }

    /**
     * 保存数据到本地文件
     */
    async saveData() {
        try {
            const data = {
                tasks: this.tasks,
                settings: this.settings,
                lastModified: new Date().toISOString()
            };

            // 由于浏览器安全限制，我们使用下载方式保存数据
            const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: 'application/json'
            });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = this.dataFile;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            console.log('数据保存成功');
        } catch (error) {
            console.error('保存数据失败:', error);
        }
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
        const addedTasks = [];

        let currentDate = new Date(startDate);

        while (!endDate || currentDate <= endDate) {
            const task = this.addTask({
                title: taskData.title,
                description: taskData.description,
                priority: taskData.priority || 'medium',
                deadline: currentDate.toISOString(),
                isPeriodic: true,
                periodicType: periodicType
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
     * 导出数据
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