const TaskApp = (() => {
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const DOM = {
    form: $('.input-wrapper'),
    input: $('.todo-input'),
    list: $('.todo-list'),
    count: $('#count'),
    clearBtn: $('.clear-btn'),
    filterBtns: $$('.filter-btn'),
  };

  let tasks = [];
  let filter = 'all';

  function load() {
    try {
      const data = localStorage.getItem('tasks');
      tasks = data ? JSON.parse(data) : [];
    } catch {
      tasks = [];
    }
  }

  function save() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }

  function getFiltered() {
    if (filter === 'active') return tasks.filter(t => !t.completed);
    if (filter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  }

  function activeCount() {
    return tasks.filter(t => !t.completed).length;
  }

  function completedCount() {
    return tasks.filter(t => t.completed).length;
  }

  function updateFooter() {
    const count = activeCount();
    DOM.count.textContent = count;
    DOM.count.classList.remove('count-animate');
    void DOM.count.offsetWidth;
    DOM.count.classList.add('count-animate');

    if (completedCount() > 0 && filter !== 'active') {
      DOM.clearBtn.classList.add('visible');
    } else {
      DOM.clearBtn.classList.remove('visible');
    }
  }

  function renderTask(task) {
    const li = document.createElement('li');
    li.className = `task${task.completed ? ' completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <label class="task-check">
        <input type="checkbox" ${task.completed ? 'checked' : ''} />
        <span class="check-visual"><i class="fas fa-check"></i></span>
      </label>
      <span class="task-text">${escapeHtml(task.text)}</span>
      <button class="task-delete" aria-label="Delete task">
        <i class="fas fa-trash-can"></i>
      </button>
    `;

    const checkbox = li.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
      toggleTask(task.id);
    });

    const deleteBtn = li.querySelector('.task-delete');
    deleteBtn.addEventListener('click', () => {
      deleteTask(task.id, li);
    });

    return li;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function render() {
    const fragment = document.createDocumentFragment();
    const filtered = getFiltered();

    if (filtered.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      const icon = filter === 'completed'
        ? 'fa-face-smile-wink'
        : filter === 'active'
        ? 'fa-pen'
        : 'fa-list-check';
      const msg = filter === 'completed'
        ? 'No completed tasks yet'
        : filter === 'active'
        ? 'No active tasks — you\'re all caught up!'
        : 'Your todo list is empty';
      empty.innerHTML = `<i class="fas ${icon}"></i><p>${msg}</p>`;
      fragment.appendChild(empty);
    } else {
      filtered.forEach(t => fragment.appendChild(renderTask(t)));
    }

    DOM.list.innerHTML = '';
    DOM.list.appendChild(fragment);
    updateFooter();
  }

  function addTask(text) {
    text = text.trim();
    if (!text) return;

    const task = {
      id: Date.now() + Math.random(),
      text,
      completed: false,
    };

    tasks.unshift(task);
    save();

    if (filter === 'completed') {
      load();
      render();
      return;
    }

    const li = renderTask(task);
    DOM.list.insertBefore(li, DOM.list.firstChild);
    const empty = $('.empty-state', DOM.list);
    if (empty) empty.remove();
    updateFooter();
  }

  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    save();

    const li = $(`.task[data-id="${id}"]`);
    if (li) {
      li.classList.toggle('completed');
      const cb = li.querySelector('input[type="checkbox"]');
      cb.checked = task.completed;
    }

    if (filter !== 'all') {
      setTimeout(() => {
        load();
        render();
      }, 350);
    } else {
      updateFooter();
    }
  }

  function deleteTask(id, li) {
    li.classList.add('task-exit');
    li.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      save();
      render();
    }, { once: true });
  }

  function clearCompleted() {
    const completed = tasks.filter(t => t.completed);
    if (completed.length === 0) return;

    const lis = $$('.task.completed', DOM.list);
    let removed = 0;
    const total = lis.length;

    lis.forEach(li => {
      li.classList.add('task-exit');
      li.addEventListener('animationend', () => {
        removed++;
        if (removed === total) {
          tasks = tasks.filter(t => !t.completed);
          save();
          render();
        }
      }, { once: true });
    });
  }

  function setFilter(newFilter) {
    filter = newFilter;
    DOM.filterBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    render();
  }

  function init() {
    load();
    render();

    DOM.form.addEventListener('submit', (e) => {
      e.preventDefault();
      addTask(DOM.input.value);
      DOM.input.value = '';
      DOM.input.focus();
    });

    DOM.filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        setFilter(btn.dataset.filter);
      });
    });

    DOM.clearBtn.addEventListener('click', clearCompleted);
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', TaskApp.init);
