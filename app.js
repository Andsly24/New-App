/**
 * TaskPulse Pro — Application Logic & Web Storage Engine
 * Standard Vanilla JavaScript (ES6+)
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. Data Store & Storage Manager
  // ==========================================================================
  const STORAGE_KEY = 'taskpulse_tasks_v1';
  let lastDeletedTask = null; // For Undo capability

  const INITIAL_DEMO_TASKS = [
    {
      id: 'demo-1',
      title: 'Design Dark Glassmorphism Design System',
      description: 'Create a cohesive dark glass visual hierarchy with glowing accents and responsive grid layouts.',
      category: 'Projects',
      priority: 'urgent',
      status: 'in-progress',
      dueDate: new Date(Date.now() + 86400000 * 1).toISOString().slice(0, 16), // Tomorrow
      starred: true,
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      subtasks: [
        { id: 'st-1-1', title: 'Define color palette without CSS variables', completed: true },
        { id: 'st-1-2', title: 'Build responsive navigation sidebar', completed: true },
        { id: 'st-1-3', title: 'Implement card hover micro-animations', completed: false }
      ]
    },
    {
      id: 'demo-2',
      title: 'Launch Q4 Product Roadmap & Feature Spec',
      description: 'Align with engineering leads on sprint goals, milestone deliverables, and client rollout schedule.',
      category: 'Work',
      priority: 'high',
      status: 'in-progress',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16),
      starred: true,
      createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      subtasks: [
        { id: 'st-2-1', title: 'Draft technical requirements doc', completed: true },
        { id: 'st-2-2', title: 'Review resource allocation', completed: false }
      ]
    },
    {
      id: 'demo-3',
      title: 'Review Monthly Financial Statements & Portfolio',
      description: 'Audit budget variance report and update quarterly projections for operational expenses.',
      category: 'Finance',
      priority: 'medium',
      status: 'todo',
      dueDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 16),
      starred: false,
      createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      subtasks: [
        { id: 'st-3-1', title: 'Export Q3 ledger', completed: false },
        { id: 'st-3-2', title: 'Reconcile invoice statements', completed: false }
      ]
    },
    {
      id: 'demo-4',
      title: 'Weekly High-Intensity Gym & Cardio Session',
      description: 'Complete 45-minute strength training followed by recovery stretching and hydration.',
      category: 'Health',
      priority: 'medium',
      status: 'todo',
      dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
      starred: false,
      createdAt: new Date(Date.now() - 3600000 * 36).toISOString(),
      subtasks: [
        { id: 'st-4-1', title: 'Warm-up 10 mins', completed: false },
        { id: 'st-4-2', title: 'Core & Leg workout', completed: false }
      ]
    },
    {
      id: 'demo-5',
      title: 'Team Sync & Sprint Retro Meeting',
      description: 'Review key highlights from last week, address technical debt, and plan upcoming tickets.',
      category: 'Work',
      priority: 'low',
      status: 'completed',
      dueDate: new Date(Date.now() - 86400000 * 1).toISOString().slice(0, 16), // Yesterday
      starred: false,
      createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
      subtasks: [
        { id: 'st-5-1', title: 'Gather feedback points', completed: true },
        { id: 'st-5-2', title: 'Publish meeting notes', completed: true }
      ]
    }
  ];

  class TaskManager {
    constructor() {
      this.tasks = this.loadFromStorage();
    }

    loadFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_TASKS));
          return INITIAL_DEMO_TASKS;
        }
        return JSON.parse(raw);
      } catch (err) {
        console.error('Failed to parse Web Storage data:', err);
        return INITIAL_DEMO_TASKS;
      }
    }

    saveToStorage() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
        this.updateStorageIndicator();
      } catch (err) {
        console.error('Failed to save to Web Storage:', err);
        showToast('Web storage limit reached or disabled', 'error');
      }
    }

    updateStorageIndicator() {
      const fillBar = document.getElementById('storage-bar-fill');
      const totalMeta = document.getElementById('task-total-meta');
      const statusText = document.getElementById('storage-status-text');

      if (totalMeta) totalMeta.textContent = `${this.tasks.length} tasks saved`;
      const bytes = new Blob([JSON.stringify(this.tasks)]).size;
      const approxCapacity = 5 * 1024 * 1024; // ~5MB
      const pct = Math.min(Math.max(Math.round((bytes / approxCapacity) * 100), 4), 100);
      if (fillBar) fillBar.style.width = `${pct}%`;
      if (statusText) statusText.textContent = 'Active (Local)';
    }

    getAllTasks() {
      return [...this.tasks];
    }

    getTaskById(id) {
      return this.tasks.find(t => t.id === id);
    }

    addTask(data) {
      const newTask = {
        id: 'task-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        title: data.title.trim(),
        description: data.description ? data.description.trim() : '',
        category: data.category || 'Work',
        priority: data.priority || 'medium',
        status: data.status || 'todo',
        dueDate: data.dueDate || '',
        starred: !!data.starred,
        createdAt: new Date().toISOString(),
        subtasks: Array.isArray(data.subtasks) ? data.subtasks : []
      };

      this.tasks.unshift(newTask);
      this.saveToStorage();
      return newTask;
    }

    updateTask(id, updatedFields) {
      const index = this.tasks.findIndex(t => t.id === id);
      if (index !== -1) {
        this.tasks[index] = { ...this.tasks[index], ...updatedFields };
        this.saveToStorage();
        return this.tasks[index];
      }
      return null;
    }

    deleteTask(id) {
      const index = this.tasks.findIndex(t => t.id === id);
      if (index !== -1) {
        lastDeletedTask = { task: this.tasks[index], index };
        this.tasks.splice(index, 1);
        this.saveToStorage();
        return true;
      }
      return false;
    }

    undoDelete() {
      if (lastDeletedTask) {
        this.tasks.splice(lastDeletedTask.index, 0, lastDeletedTask.task);
        this.saveToStorage();
        const restored = lastDeletedTask.task;
        lastDeletedTask = null;
        return restored;
      }
      return null;
    }

    toggleComplete(id) {
      const task = this.getTaskById(id);
      if (task) {
        task.status = task.status === 'completed' ? 'todo' : 'completed';
        this.saveToStorage();
        return task;
      }
      return null;
    }

    toggleStar(id) {
      const task = this.getTaskById(id);
      if (task) {
        task.starred = !task.starred;
        this.saveToStorage();
        return task;
      }
      return null;
    }

    toggleSubtask(taskId, subtaskId) {
      const task = this.getTaskById(taskId);
      if (task && task.subtasks) {
        const sub = task.subtasks.find(s => s.id === subtaskId);
        if (sub) {
          sub.completed = !sub.completed;
          this.saveToStorage();
          return task;
        }
      }
      return null;
    }

    resetDemo() {
      this.tasks = JSON.parse(JSON.stringify(INITIAL_DEMO_TASKS));
      this.saveToStorage();
    }

    exportJSON() {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(this.tasks, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `TaskPulse_Backup_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }

    importJSON(jsonText) {
      try {
        const parsed = JSON.parse(jsonText);
        if (Array.isArray(parsed)) {
          this.tasks = parsed;
          this.saveToStorage();
          return true;
        }
      } catch (err) {
        console.error('Import error:', err);
      }
      return false;
    }

    getFilteredTasks({ filter = 'all', category = 'all', priority = 'all', search = '', sort = 'created-desc' }) {
      const nowStr = new Date().toISOString().slice(0, 10);

      let result = this.tasks.filter(t => {
        // 1. Primary Filter Type
        if (filter === 'today') {
          if (!t.dueDate) return false;
          if (!t.dueDate.startsWith(nowStr)) return false;
        } else if (filter === 'starred') {
          if (!t.starred) return false;
        } else if (filter === 'completed') {
          if (t.status !== 'completed') return false;
        } else if (filter === 'overdue') {
          if (t.status === 'completed' || !t.dueDate) return false;
          if (t.dueDate >= new Date().toISOString().slice(0, 16)) return false;
        }

        // 2. Category Filter
        if (category !== 'all' && t.category !== category) return false;

        // 3. Priority Filter
        if (priority !== 'all' && t.priority !== priority) return false;

        // 4. Search Query
        if (search) {
          const q = search.toLowerCase();
          const matchTitle = t.title.toLowerCase().includes(q);
          const matchDesc = t.description.toLowerCase().includes(q);
          const matchSub = t.subtasks && t.subtasks.some(s => s.title.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchSub) return false;
        }

        return true;
      });

      // 5. Sorting
      result.sort((a, b) => {
        // Always place starred items first unless sorting explicitly
        if (a.starred !== b.starred && sort !== 'title-asc') {
          return a.starred ? -1 : 1;
        }

        if (sort === 'created-desc') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        } else if (sort === 'created-asc') {
          return new Date(a.createdAt) - new Date(b.createdAt);
        } else if (sort === 'due-asc') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        } else if (sort === 'priority-desc') {
          const pOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
          return pOrder[b.priority] - pOrder[a.priority];
        } else if (sort === 'title-asc') {
          return a.title.localeCompare(b.title);
        }
        return 0;
      });

      return result;
    }

    getStats() {
      const total = this.tasks.length;
      const completed = this.tasks.filter(t => t.status === 'completed').length;
      const pending = total - completed;
      const inProgress = this.tasks.filter(t => t.status === 'in-progress').length;
      
      const nowStr = new Date().toISOString().slice(0, 16);
      const overdue = this.tasks.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate < nowStr).length;
      const urgent = this.tasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length;
      
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

      return { total, completed, pending, inProgress, urgentOrOverdue: urgent + overdue, pct };
    }
  }

  // Instantiate TaskManager
  const taskManager = new TaskManager();

  // ==========================================================================
  // 2. Application UI Controller
  // ==========================================================================
  let currentView = 'grid'; // 'grid' | 'list' | 'kanban'
  let currentFilter = 'all'; // 'all' | 'today' | 'starred' | 'completed' | 'overdue'
  let currentCategory = 'all';
  let currentPriority = 'all';
  let currentSearch = '';
  let currentSort = 'created-desc';

  // DOM Elements Cache
  const gridViewContainer = document.getElementById('grid-view-container');
  const listViewContainer = document.getElementById('list-view-container');
  const kanbanViewContainer = document.getElementById('kanban-view-container');
  const emptyState = document.getElementById('empty-state');
  const taskGrid = document.getElementById('task-grid');
  const taskListBody = document.getElementById('task-list-body');
  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const priorityFilterSelect = document.getElementById('priority-filter-select');

  const taskModalOverlay = document.getElementById('task-modal-overlay');
  const taskForm = document.getElementById('task-form');
  const modalTitleText = document.getElementById('modal-title-text');
  const taskIdInput = document.getElementById('task-id-input');
  const taskTitleInput = document.getElementById('task-title-input');
  const taskDescInput = document.getElementById('task-desc-input');
  const taskCategoryInput = document.getElementById('task-category-input');
  const taskPriorityInput = document.getElementById('task-priority-input');
  const taskStatusInput = document.getElementById('task-status-input');
  const taskDuedateInput = document.getElementById('task-duedate-input');
  const taskStarredInput = document.getElementById('task-starred-input');
  const subtaskInputsList = document.getElementById('subtask-inputs-list');

  // Categories Definition
  const CATEGORIES = ['Work', 'Personal', 'Health', 'Finance', 'Projects', 'Ideas'];

  // Initialize UI
  function init() {
    renderCategoryFilters();
    bindEvents();
    renderAll();
    taskManager.updateStorageIndicator();
  }

  function renderCategoryFilters() {
    const listEl = document.getElementById('category-filter-list');
    if (!listEl) return;

    let html = `
      <button class="category-item ${currentCategory === 'all' ? 'active' : ''}" data-category="all">
        <span class="category-dot" style="background-color: #94a3b8;"></span>
        <span>All Categories</span>
      </button>
    `;

    CATEGORIES.forEach(cat => {
      const active = currentCategory === cat ? 'active' : '';
      html += `
        <button class="category-item ${active}" data-category="${cat}">
          <span class="category-dot ${cat}"></span>
          <span>${cat}</span>
        </button>
      `;
    });

    listEl.innerHTML = html;
  }

  function renderAll() {
    updateStatsUI();
    updateFilterCounts();

    const filteredTasks = taskManager.getFilteredTasks({
      filter: currentFilter,
      category: currentCategory,
      priority: currentPriority,
      search: currentSearch,
      sort: currentSort
    });

    // Update view visibility
    gridViewContainer.classList.remove('active');
    listViewContainer.classList.remove('active');
    kanbanViewContainer.classList.remove('active');

    if (filteredTasks.length === 0) {
      emptyState.style.display = 'flex';
    } else {
      emptyState.style.display = 'none';
      if (currentView === 'grid') {
        gridViewContainer.classList.add('active');
        renderGridView(filteredTasks);
      } else if (currentView === 'list') {
        listViewContainer.classList.add('active');
        renderListView(filteredTasks);
      } else if (currentView === 'kanban') {
        kanbanViewContainer.classList.add('active');
        renderKanbanView(filteredTasks);
      }
    }
  }

  function updateStatsUI() {
    const stats = taskManager.getStats();
    document.getElementById('stat-total-count').textContent = stats.total;
    document.getElementById('stat-completed-count').textContent = stats.completed;
    document.getElementById('stat-pending-count').textContent = stats.pending;
    document.getElementById('stat-urgent-count').textContent = stats.urgentOrOverdue;

    document.getElementById('stat-completion-pct').textContent = `${stats.pct}% productivity`;
    document.getElementById('stat-in-progress-count').textContent = `${stats.inProgress} in progress`;
  }

  function updateFilterCounts() {
    const all = taskManager.getAllTasks();
    const nowStr = new Date().toISOString().slice(0, 10);
    const nowISO = new Date().toISOString().slice(0, 16);

    document.getElementById('count-all').textContent = all.length;
    document.getElementById('count-today').textContent = all.filter(t => t.dueDate && t.dueDate.startsWith(nowStr)).length;
    document.getElementById('count-starred').textContent = all.filter(t => t.starred).length;
    document.getElementById('count-completed').textContent = all.filter(t => t.status === 'completed').length;
    document.getElementById('count-overdue').textContent = all.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate < nowISO).length;
  }

  // ==========================================================================
  // Renderers: Grid, List, Kanban
  // ==========================================================================
  function renderGridView(tasks) {
    taskGrid.innerHTML = '';
    tasks.forEach(task => {
      const card = createGridCardElement(task);
      taskGrid.appendChild(card);
    });
  }

  function createGridCardElement(task) {
    const card = document.createElement('div');
    card.className = `task-card ${task.status === 'completed' ? 'completed' : ''}`;
    card.dataset.id = task.id;

    // Subtask calculations
    const totalSub = task.subtasks ? task.subtasks.length : 0;
    const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const subPct = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : 0;

    // Date status
    let dueHtml = '';
    if (task.dueDate) {
      const formattedDate = formatDueDate(task.dueDate);
      const isOverdue = task.status !== 'completed' && task.dueDate < new Date().toISOString().slice(0, 16);
      const isToday = task.dueDate.startsWith(new Date().toISOString().slice(0, 10));
      const cls = isOverdue ? 'overdue' : (isToday ? 'today' : '');
      dueHtml = `
        <div class="due-date-badge ${cls}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          <span>${formattedDate}</span>
        </div>
      `;
    } else {
      dueHtml = `<div class="due-date-badge">No due date</div>`;
    }

    card.innerHTML = `
      <div class="card-header-row">
        <div class="card-badges">
          <span class="badge badge-category">
            <span class="category-dot ${task.category}"></span>
            ${task.category}
          </span>
          <span class="badge badge-priority ${task.priority}">${task.priority}</span>
        </div>
        <button class="btn-star ${task.starred ? 'starred' : ''}" title="${task.starred ? 'Unstar task' : 'Star task'}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
        </button>
      </div>

      <div class="card-main">
        <label class="custom-checkbox-container">
          <input type="checkbox" class="task-checkbox" ${task.status === 'completed' ? 'checked' : ''}>
          <span class="custom-checkmark"></span>
        </label>

        <div class="task-card-content">
          <h3 class="task-card-title">${escapeHTML(task.title)}</h3>
          ${task.description ? `<p class="task-card-desc">${escapeHTML(task.description)}</p>` : ''}

          ${totalSub > 0 ? `
            <div class="subtask-progress-box">
              <div class="subtask-progress-header">
                <span>Subtasks (${completedSub}/${totalSub})</span>
                <span>${subPct}%</span>
              </div>
              <div class="subtask-progress-bar">
                <div class="subtask-progress-fill" style="width: ${subPct}%;"></div>
              </div>
              <div class="subtask-inline-checklist">
                ${task.subtasks.map(s => `
                  <div class="subtask-inline-item ${s.completed ? 'completed' : ''}" data-subid="${s.id}">
                    <input type="checkbox" ${s.completed ? 'checked' : ''} class="subtask-toggle">
                    <span>${escapeHTML(s.title)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="card-footer-row">
        ${dueHtml}
        <div class="card-actions">
          <button class="btn-card-action btn-edit-task" title="Edit Task">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn-card-action danger btn-delete-task" title="Delete Task">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      </div>
    `;

    // Bind card internal actions
    card.querySelector('.task-checkbox').addEventListener('change', () => {
      taskManager.toggleComplete(task.id);
      renderAll();
    });

    card.querySelector('.btn-star').addEventListener('click', () => {
      taskManager.toggleStar(task.id);
      renderAll();
    });

    card.querySelector('.btn-edit-task').addEventListener('click', () => {
      openTaskModal(task);
    });

    card.querySelector('.btn-delete-task').addEventListener('click', () => {
      taskManager.deleteTask(task.id);
      showToast('Task deleted', 'info', () => {
        taskManager.undoDelete();
        renderAll();
      });
      renderAll();
    });

    card.querySelectorAll('.subtask-toggle').forEach(chk => {
      chk.addEventListener('change', (e) => {
        const subid = e.target.closest('.subtask-inline-item').dataset.subid;
        taskManager.toggleSubtask(task.id, subid);
        renderAll();
      });
    });

    return card;
  }

  function renderListView(tasks) {
    taskListBody.innerHTML = '';
    tasks.forEach(task => {
      const tr = document.createElement('tr');
      tr.className = task.status === 'completed' ? 'completed' : '';

      const totalSub = task.subtasks ? task.subtasks.length : 0;
      const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;

      tr.innerHTML = `
        <td>
          <label class="custom-checkbox-container">
            <input type="checkbox" class="task-checkbox" ${task.status === 'completed' ? 'checked' : ''}>
            <span class="custom-checkmark"></span>
          </label>
        </td>
        <td>
          <div class="task-title-cell">
            <span class="task-title-text">${escapeHTML(task.title)}</span>
            ${task.description ? `<span class="task-desc-subtext">${escapeHTML(task.description)}</span>` : ''}
          </div>
        </td>
        <td>
          <span class="badge badge-category">
            <span class="category-dot ${task.category}"></span>
            ${task.category}
          </span>
        </td>
        <td>
          <span class="badge badge-priority ${task.priority}">${task.priority}</span>
        </td>
        <td>
          <span style="font-size: 13px; color: #94a3b8;">
            ${totalSub > 0 ? `${completedSub}/${totalSub} completed` : '—'}
          </span>
        </td>
        <td>
          <span style="font-size: 13px; color: #94a3b8;">
            ${task.dueDate ? formatDueDate(task.dueDate) : '—'}
          </span>
        </td>
        <td class="text-right">
          <div class="card-actions" style="justify-content: flex-end;">
            <button class="btn-card-action btn-edit-task" title="Edit">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn-card-action danger btn-delete-task" title="Delete">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.task-checkbox').addEventListener('change', () => {
        taskManager.toggleComplete(task.id);
        renderAll();
      });

      tr.querySelector('.btn-edit-task').addEventListener('click', () => {
        openTaskModal(task);
      });

      tr.querySelector('.btn-delete-task').addEventListener('click', () => {
        taskManager.deleteTask(task.id);
        showToast('Task deleted', 'info', () => {
          taskManager.undoDelete();
          renderAll();
        });
        renderAll();
      });

      taskListBody.appendChild(tr);
    });
  }

  function renderKanbanView(tasks) {
    const todoCol = document.getElementById('kanban-cards-todo');
    const inProgressCol = document.getElementById('kanban-cards-in-progress');
    const completedCol = document.getElementById('kanban-cards-completed');

    todoCol.innerHTML = '';
    inProgressCol.innerHTML = '';
    completedCol.innerHTML = '';

    let todoCount = 0, inProgressCount = 0, completedCount = 0;

    tasks.forEach(task => {
      const card = createGridCardElement(task);
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', task.id);
      });

      if (task.status === 'completed') {
        completedCol.appendChild(card);
        completedCount++;
      } else if (task.status === 'in-progress') {
        inProgressCol.appendChild(card);
        inProgressCount++;
      } else {
        todoCol.appendChild(card);
        todoCount++;
      }
    });

    document.getElementById('kanban-count-todo').textContent = todoCount;
    document.getElementById('kanban-count-in-progress').textContent = inProgressCount;
    document.getElementById('kanban-count-completed').textContent = completedCount;

    // Enable drag and drop on columns
    [todoCol, inProgressCol, completedCol].forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });

      col.addEventListener('dragleave', () => {
        col.classList.remove('drag-over');
      });

      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const taskId = e.dataTransfer.getData('text/plain');
        const targetStatus = col.dataset.status;
        if (taskId && targetStatus) {
          taskManager.updateTask(taskId, { status: targetStatus });
          renderAll();
        }
      });
    });
  }

  // ==========================================================================
  // Modal & Form Handling
  // ==========================================================================
  function openTaskModal(task = null, defaultStatus = 'todo') {
    taskForm.reset();
    subtaskInputsList.innerHTML = '';

    if (task) {
      modalTitleText.textContent = 'Edit Task';
      taskIdInput.value = task.id;
      taskTitleInput.value = task.title;
      taskDescInput.value = task.description || '';
      taskCategoryInput.value = task.category || 'Work';
      taskPriorityInput.value = task.priority || 'medium';
      taskStatusInput.value = task.status || 'todo';
      taskDuedateInput.value = task.dueDate || '';
      taskStarredInput.checked = !!task.starred;

      if (task.subtasks) {
        task.subtasks.forEach(s => addSubtaskInputField(s.title, s.completed));
      }
    } else {
      modalTitleText.textContent = 'Create New Task';
      taskIdInput.value = '';
      taskStatusInput.value = defaultStatus;
      // Add one default subtask input
      addSubtaskInputField('', false);
    }

    taskModalOverlay.classList.add('active');
    setTimeout(() => taskTitleInput.focus(), 100);
  }

  function closeTaskModal() {
    taskModalOverlay.classList.remove('active');
  }

  function addSubtaskInputField(title = '', completed = false) {
    const div = document.createElement('div');
    div.className = 'subtask-input-item';
    div.innerHTML = `
      <input type="text" class="subtask-text-input" placeholder="Subtask item..." value="${escapeHTML(title)}">
      <button type="button" class="btn-remove-subtask-input">&times;</button>
    `;

    div.querySelector('.btn-remove-subtask-input').addEventListener('click', () => {
      div.remove();
    });

    subtaskInputsList.appendChild(div);
  }

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = taskTitleInput.value.trim();
    if (!title) return;

    // Collect subtasks
    const subtaskInputs = subtaskInputsList.querySelectorAll('.subtask-text-input');
    const subtasks = [];
    subtaskInputs.forEach(input => {
      const val = input.value.trim();
      if (val) {
        subtasks.push({
          id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          title: val,
          completed: false
        });
      }
    });

    const formData = {
      title,
      description: taskDescInput.value.trim(),
      category: taskCategoryInput.value,
      priority: taskPriorityInput.value,
      status: taskStatusInput.value,
      dueDate: taskDuedateInput.value,
      starred: taskStarredInput.checked,
      subtasks
    };

    const editId = taskIdInput.value;
    if (editId) {
      taskManager.updateTask(editId, formData);
      showToast('Task updated successfully', 'success');
    } else {
      taskManager.addTask(formData);
      showToast('New task created', 'success');
    }

    closeTaskModal();
    renderAll();
  });

  // ==========================================================================
  // Event Bindings
  // ==========================================================================
  function bindEvents() {
    // Add task buttons
    document.getElementById('header-add-btn').addEventListener('click', () => openTaskModal());
    document.getElementById('sidebar-add-btn').addEventListener('click', () => openTaskModal());
    document.getElementById('empty-state-add-btn').addEventListener('click', () => openTaskModal());

    document.querySelectorAll('.kanban-add-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const defaultStatus = btn.dataset.statusDefault || 'todo';
        openTaskModal(null, defaultStatus);
      });
    });

    // Modal Cancel & Close
    document.getElementById('modal-close-btn').addEventListener('click', closeTaskModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', closeTaskModal);
    document.getElementById('btn-add-subtask-input').addEventListener('click', () => addSubtaskInputField('', false));

    taskModalOverlay.addEventListener('click', (e) => {
      if (e.target === taskModalOverlay) closeTaskModal();
    });

    // View Switcher Buttons
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
        document.querySelectorAll(`[data-view="${currentView}"]`).forEach(b => b.classList.add('active'));
        renderAll();
      });
    });

    // Filter Navigation Buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;

        // Update Title
        const titleMap = {
          all: 'All Tasks',
          today: 'Due Today',
          starred: 'Starred Tasks',
          completed: 'Completed Tasks',
          overdue: 'Overdue Tasks'
        };
        document.getElementById('current-view-title').textContent = titleMap[currentFilter] || 'Tasks';
        renderAll();
      });
    });

    // Category Filter Buttons
    document.getElementById('category-filter-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (btn) {
        currentCategory = btn.dataset.category;
        renderCategoryFilters();
        renderAll();
      }
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
      currentSearch = e.target.value.trim();
      renderAll();
    });

    // Sort & Priority Selects
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      renderAll();
    });

    priorityFilterSelect.addEventListener('change', (e) => {
      currentPriority = e.target.value;
      renderAll();
    });

    // Import / Export / Reset
    document.getElementById('btn-export-data').addEventListener('click', () => taskManager.exportJSON());

    const importFileInput = document.getElementById('import-file-input');
    document.getElementById('btn-import-data').addEventListener('click', () => importFileInput.click());

    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          if (taskManager.importJSON(evt.target.result)) {
            showToast('Tasks imported successfully', 'success');
            renderAll();
          } else {
            showToast('Invalid JSON file format', 'error');
          }
        };
        reader.readAsText(file);
      }
    });

    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      if (confirm('Reset tasks back to sample demo data?')) {
        taskManager.resetDemo();
        showToast('Reset to demo tasks', 'info');
        renderAll();
      }
    });

    // Mobile Sidebar Toggle
    const sidebar = document.getElementById('sidebar');
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== searchInput && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape' && taskModalOverlay.classList.contains('active')) {
        closeTaskModal();
      }
    });
  }

  // ==========================================================================
  // Helper Functions
  // ==========================================================================
  function showToast(message, type = 'info', undoCallback = null) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let actionBtnHtml = '';
    if (undoCallback) {
      actionBtnHtml = `<button class="toast-action-btn">Undo</button>`;
    }

    toast.innerHTML = `
      <div class="toast-content">
        <span>${escapeHTML(message)}</span>
      </div>
      ${actionBtnHtml}
    `;

    if (undoCallback) {
      toast.querySelector('.toast-action-btn').addEventListener('click', () => {
        undoCallback();
        toast.remove();
      });
    }

    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  function formatDueDate(datetimeStr) {
    if (!datetimeStr) return '';
    const date = new Date(datetimeStr);
    if (isNaN(date.getTime())) return datetimeStr;

    const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString(undefined, options);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Launch App
  init();
});
