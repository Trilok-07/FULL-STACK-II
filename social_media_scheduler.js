const PLATFORM_CONSTRAINTS = {
  twitter: { name: 'Twitter', limit: 280 },
  facebook: { name: 'Facebook', limit: 63206 },
  linkedin: { name: 'LinkedIn', limit: 3000 }
};

const MOCK_USERS = {
  'admin@demo.com': { password: 'password', role: 'Admin', name: 'Alice (Admin)' },
  'editor@demo.com': { password: 'password', role: 'Editor', name: 'Bob (Editor)' },
  'viewer@demo.com': { password: 'password', role: 'Viewer', name: 'Charlie (Viewer)' }
};

const LocalStorage = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key) {
    localStorage.removeItem(key);
  }
};

const state = {
  auth: {
    user: LocalStorage.get('user', null),
    token: LocalStorage.get('token', null),
    get isAuthenticated() {
      return !!this.token;
    }
  },
  posts: {
    items: LocalStorage.get('posts', [])
  },
  ui: {
    activeTab: 'compose',
    isMobileMenuOpen: false,
    editingPostId: null,
    toasts: []
  }
};

const toastContainer = document.getElementById('toast-container');
const appRoot = document.getElementById('app');

function showToast(type, message) {
  const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  state.ui.toasts.push({ id, type, message });
  renderToasts();
  setTimeout(() => {
    state.ui.toasts = state.ui.toasts.filter(t => t.id !== id);
    renderToasts();
  }, 4000);
}

function renderToasts() {
  toastContainer.innerHTML = '';
  state.ui.toasts.forEach(toast => {
    const toastEl = document.createElement('div');
    toastEl.className = `toast ${toast.type}`;
    toastEl.innerHTML = `
      <span>${toast.message}</span>
      <button aria-label="Dismiss toast">✕</button>
    `;
    toastEl.querySelector('button').addEventListener('click', () => {
      state.ui.toasts = state.ui.toasts.filter(t => t.id !== toast.id);
      renderToasts();
    });
    toastContainer.appendChild(toastEl);
  });
}

function loginUser(email, password) {
  const user = MOCK_USERS[email];
  if (user && user.password === password) {
    state.auth.user = { email, name: user.name, role: user.role };
    state.auth.token = 'mock-token';
    LocalStorage.set('user', state.auth.user);
    LocalStorage.set('token', state.auth.token);
    showToast('success', `Welcome back, ${user.name}!`);
    return true;
  }
  showToast('error', 'Invalid credentials. Use admin@demo.com / password');
  return false;
}

function logoutUser() {
  state.auth.user = null;
  state.auth.token = null;
  LocalStorage.remove('user');
  LocalStorage.remove('token');
  showToast('success', 'Logged out successfully.');
  renderApp();
}

function savePosts() {
  LocalStorage.set('posts', state.posts.items);
}

function getEditingPost() {
  return state.posts.items.find(post => post.id === state.ui.editingPostId) || null;
}

function setEditingPost(postId) {
  state.ui.editingPostId = postId;
  renderApp();
}

function deletePost(postId) {
  state.posts.items = state.posts.items.filter(post => post.id !== postId);
  savePosts();
  renderApp();
}

function savePost(post) {
  const existingIndex = state.posts.items.findIndex(item => item.id === post.id);
  if (existingIndex !== -1) {
    state.posts.items[existingIndex] = post;
  } else {
    state.posts.items.push(post);
  }
  savePosts();
}

function getDrafts() {
  return state.posts.items.filter(post => post.status === 'draft');
}

function getScheduledPosts() {
  return state.posts.items.filter(post => post.status === 'scheduled');
}

function buildCalendarGrid(currentDate) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDayIndex; i += 1) {
    const date = new Date(year, month, i - firstDayIndex + 1);
    cells.push({ date, isCurrentMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ date: new Date(year, month, day), isCurrentMonth: true });
  }

  while (cells.length < 35) {
    const nextDay = cells.length - firstDayIndex - daysInMonth + 1;
    cells.push({ date: new Date(year, month + 1, nextDay), isCurrentMonth: false });
  }

  return cells;
}

function formatDateIso(date) {
  return date.toISOString().slice(0, 10);
}

function getPostsByDate() {
  return getScheduledPosts().reduce((map, post) => {
    if (post.scheduleDate) {
      map[post.scheduleDate] = map[post.scheduleDate] || [];
      map[post.scheduleDate].push(post);
    }
    return map;
  }, {});
}

function renderLoginScreen() {
  appRoot.innerHTML = `
    <section class="login-screen">
      <div class="login-card">
        <div style="text-align:center; margin-bottom:1.5rem;">
          <div style="display:inline-flex; align-items:center; justify-content:center; width:56px; height:56px; border-radius:18px; background:#2563eb; color:white; margin:0 auto 1rem;">🔒</div>
          <h2>System Login</h2>
          <p>Enter your credentials to access the workspace.</p>
        </div>
        <form id="login-form">
          <div class="form-group">
            <label for="login-email">Email Address</label>
            <input id="login-email" type="email" placeholder="admin@demo.com" required />
          </div>
          <div class="form-group">
            <label for="login-password">Password</label>
            <input id="login-password" type="password" placeholder="••••••••" required />
          </div>
          <div class="actions-row" style="justify-content:center;">
            <button type="submit" class="button-primary">Sign In</button>
          </div>
        </form>
        <div class="login-hint">
          <strong>Demo Accounts</strong><br />
          admin@demo.com (Full Access)<br />
          editor@demo.com (Can Create/Edit)<br />
          viewer@demo.com (Read Only)
        </div>
      </div>
    </section>
  `;

  const form = document.getElementById('login-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    if (loginUser(email, password)) {
      state.ui.activeTab = 'compose';
      renderApp();
    }
  });
}

function renderDashboard() {
  const user = state.auth.user;
  const canCompose = user.role === 'Admin' || user.role === 'Editor';
  if (!canCompose && state.ui.activeTab === 'compose') {
    state.ui.activeTab = 'calendar';
  }

  appRoot.innerHTML = `
    <div class="page-shell layout">
      <header class="mobile-header">
        <div style="display:flex; align-items:center; gap:0.75rem;"><span style="font-size:1.1rem;">📤</span><strong>SocialSync</strong></div>
        <button id="mobile-menu-toggle">${state.ui.isMobileMenuOpen ? '✕' : '☰'}</button>
      </header>
      <aside class="sidebar ${state.ui.isMobileMenuOpen ? 'open' : ''}">
        <div class="brand"><span>📤</span><span>SocialSync</span></div>
        <div class="user-panel">
          <p style="font-size:0.9rem; margin-bottom:0.5rem;">Logged in as</p>
          <p style="font-weight:700;">${user.name}</p>
          <div class="role status-pill">Role: ${user.role}</div>
        </div>
        <nav>
          ${canCompose ? `<button id="tab-compose" class="${state.ui.activeTab === 'compose' ? 'active' : ''}">Compose</button>` : ''}
          <button id="tab-calendar" class="${state.ui.activeTab === 'calendar' ? 'active' : ''}">Calendar View</button>
        </nav>
        <div class="signout"><button id="sign-out">Sign Out</button></div>
      </aside>
      <main class="main">
        <section class="header-title">
          <h1>Workspace</h1>
          <p>Manage your multi-platform content efficiently.</p>
        </section>
        ${!canCompose && state.ui.activeTab === 'compose' ? `
          <div class="alert-box">
            <span>🔒</span>
            <div>
              <strong>Access Denied</strong>
              <p>Your current role (${user.role}) does not have permissions to compose or edit posts. Please use the Calendar view.</p>
            </div>
          </div>
        ` : renderContentSection(canCompose)}
      </main>
    </div>
  `;

  document.getElementById('mobile-menu-toggle').addEventListener('click', () => {
    state.ui.isMobileMenuOpen = !state.ui.isMobileMenuOpen;
    renderApp();
  });

  const composeTab = document.getElementById('tab-compose');
  if (composeTab) {
    composeTab.addEventListener('click', () => {
      state.ui.activeTab = 'compose';
      state.ui.isMobileMenuOpen = false;
      renderApp();
    });
  }

  document.getElementById('tab-calendar').addEventListener('click', () => {
    state.ui.activeTab = 'calendar';
    state.ui.isMobileMenuOpen = false;
    renderApp();
  });

  document.getElementById('sign-out').addEventListener('click', logoutUser);
}

function renderContentSection(canCompose) {
  if (state.ui.activeTab === 'calendar' || !canCompose) {
    return renderCalendarSection();
  }
  return renderComposeSection();
}

function renderComposeSection() {
  return `
    <div class="page-block">
      <section class="panel">
        ${renderComposerPanel()}
      </section>
      <section class="panel">
        ${renderDraftManager()}
      </section>
    </div>
  `;
}

function renderComposerPanel() {
  const editingPost = getEditingPost();
  const content = editingPost ? editingPost.content : '';
  const scheduleDate = editingPost ? editingPost.scheduleDate || '' : '';
  const platforms = editingPost ? editingPost.platforms : { twitter: true, facebook: false, linkedin: false };

  const selectedPlatforms = Object.entries(platforms).filter(([, value]) => value).map(([key]) => key);
  const limits = selectedPlatforms.map(platform => ({ platform, ...PLATFORM_CONSTRAINTS[platform] }));
  const errors = [];
  let isValid = content.trim().length > 0 && selectedPlatforms.length > 0;
  limits.forEach(({ platform, limit, name }) => {
    if (content.length > limit) {
      isValid = false;
      errors.push(`${name} limit exceeded by ${content.length - limit} chars.`);
    }
  });

  return `
    <div>
      <h2>${editingPost ? 'Edit Post' : 'Compose New Post'}</h2>
      <form id="post-form">
        <div class="form-group">
          <label>Select Platforms</label>
          <div class="platform-picker">
            ${Object.entries(PLATFORM_CONSTRAINTS).map(([key, data]) => `
             <label class="platform-option ${platforms[key] ? 'selected' : ''}">
               <input type="checkbox" name="platform-${key}" data-platform="${key}" ${platforms[key] ? 'checked' : ''} />
               <span>${data.name}</span>
             </label>
            `).join('')}
          </div>
        </div>
        <div class="form-group">
          <label for="post-content">Post Content</label>
          <textarea id="post-content" name="post-content" placeholder="What do you want to share?">${content}</textarea>
        </div>
        <div class="validation-badges">
          ${limits.map(({ name, limit, platform }) => {
            const over = content.length > limit;
            return `<span class="validation-badge ${over ? 'error' : 'ok'}">${name}: ${content.length} / ${limit}</span>`;
          }).join('')}
        </div>
        ${errors.map(error => `<div class="validation-error">⚠ ${error}</div>`).join('')}
        <div class="form-group">
          <label for="schedule-date">Schedule Date</label>
          <input id="schedule-date" type="date" value="${scheduleDate}" />
        </div>
        <div class="actions-row">
          <div class="action-group">
            <button type="button" id="schedule-post" class="button-primary ${(!isValid || !scheduleDate) ? 'disabled' : ''}">Schedule</button>
          </div>
          <div class="action-group">
            <button type="button" id="cancel-edit" class="button-secondary ${editingPost ? '' : 'disabled'}">Cancel</button>
            <button type="button" id="save-draft" class="button-primary ${!isValid ? 'disabled' : ''}">${editingPost ? 'Update Draft' : 'Save Draft'}</button>
          </div>
        </div>
      </form>
    </div>
  `;
}

function renderDraftManager() {
  const drafts = getDrafts();
  return `
    <div>
      <h2>Saved Drafts</h2>
      ${drafts.length === 0 ? `
        <div style="text-align:center; color: var(--muted); padding: 3rem 1rem;">
          <div style="font-size:1.5rem; margin-bottom:0.75rem;">✏️</div>
          <p>No drafts saved yet.</p>
        </div>
      ` : `
        <div class="drafts-list">
          ${drafts.map(draft => `
            <div class="draft-card">
              <p>${escapeHtml(draft.content)}</p>
              <div class="draft-actions">
                <button type="button" class="button-secondary" data-edit-id="${draft.id}">Edit</button>
                <button type="button" class="button-danger" data-delete-id="${draft.id}">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

function renderCalendarSection() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const currentDate = new Date(year, month, 1);
  const monthLabel = currentDate.toLocaleString('default', { month: 'long' });
  const dayCells = buildCalendarGrid(currentDate);
  const postsByDate = getPostsByDate();

  return `
    <div>
      <div class="calendar-header">
        <div>
          <h2>Schedule Calendar</h2>
          <div class="text-muted">${monthLabel} ${currentDate.getFullYear()}</div>
        </div>
        <div class="action-group">
          <button type="button" id="prev-month">←</button>
          <button type="button" id="next-month">→</button>
        </div>
      </div>
      <div class="calendar-block">
        ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => `<div class="calendar-card" style="font-weight:700; text-align:center; background:#f8fafc;">${day}</div>`).join('')}
        ${dayCells.map(cell => {
          const dateKey = formatDateIso(cell.date);
          const dayPosts = postsByDate[dateKey] || [];
          return `
            <div class="calendar-day ${cell.isCurrentMonth ? '' : 'off-month'}">
              <div class="calendar-day-header"><span>${cell.date.getDate()}</span></div>
              ${dayPosts.map(post => `
                <div class="post-pill">
                  ${escapeHtml(post.content.slice(0, 40))}
                  <div style="display:flex; gap:0.3rem; margin-top:0.5rem;">
                    <button type="button" class="button-secondary" data-edit-id="${post.id}" style="padding:0.35rem 0.55rem; font-size:0.75rem;">Edit</button>
                    <button type="button" class="button-danger" data-delete-id="${post.id}" style="padding:0.35rem 0.55rem; font-size:0.75rem;">Del</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function bindComposerEvents() {
  const form = document.getElementById('post-form');
  if (!form) return;

  const scheduleInput = document.getElementById('schedule-date');
  const contentInput = document.getElementById('post-content');
  const cancelButton = document.getElementById('cancel-edit');
  const saveDraftButton = document.getElementById('save-draft');
  const scheduleButton = document.getElementById('schedule-post');

  form.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', () => {
      state.ui.editingPostId = state.ui.editingPostId;
    });
  });

  cancelButton?.addEventListener('click', () => {
    state.ui.editingPostId = null;
    renderApp();
  });

  saveDraftButton?.addEventListener('click', () => {
    handleSubmitPost('draft');
  });

  scheduleButton?.addEventListener('click', () => {
    handleSubmitPost('scheduled');
  });
}

function handleSubmitPost(status) {
  const contentInput = document.getElementById('post-content');
  const scheduleInput = document.getElementById('schedule-date');
  const selectedPlatforms = Array.from(document.querySelectorAll('input[type="checkbox"][data-platform]'))
    .filter(input => input.checked)
    .map(input => input.dataset.platform);

  const content = contentInput?.value.trim() || '';
  const scheduleDate = scheduleInput?.value || '';
  const editingPost = getEditingPost();

  if (!selectedPlatforms.length) {
    showToast('error', 'Select at least one platform.');
    return;
  }
  if (!content) {
    showToast('error', 'Post content cannot be empty.');
    return;
  }

  if (status === 'scheduled' && !scheduleDate) {
    showToast('error', 'Please select a date to schedule.');
    return;
  }

  const activeLimits = selectedPlatforms.map(platform => ({ platform, ...PLATFORM_CONSTRAINTS[platform] }));
  const invalidLimit = activeLimits.find(limit => content.length > limit.limit);
  if (invalidLimit) {
    showToast('error', `${invalidLimit.name} limit exceeded.`);
    return;
  }

  const post = {
    id: editingPost ? editingPost.id : `post-${Date.now()}`,
    content,
    platforms: {
      twitter: selectedPlatforms.includes('twitter'),
      facebook: selectedPlatforms.includes('facebook'),
      linkedin: selectedPlatforms.includes('linkedin')
    },
    status,
    scheduleDate: status === 'scheduled' ? scheduleDate : null,
    updatedAt: new Date().toISOString()
  };

  savePost(post);
  state.ui.editingPostId = null;
  renderApp();
  showToast('success', status === 'draft' ? 'Draft saved successfully!' : 'Post scheduled successfully!');
}

function bindDraftActions() {
  document.querySelectorAll('[data-edit-id]').forEach(button => {
    button.addEventListener('click', () => {
      const id = button.dataset.editId;
      setEditingPost(id);
    });
  });

  document.querySelectorAll('[data-delete-id]').forEach(button => {
    button.addEventListener('click', () => {
      const id = button.dataset.deleteId;
      deletePost(id);
      showToast('success', 'Post deleted successfully.');
    });
  });
}

function bindCalendarActions() {
  document.getElementById('prev-month')?.addEventListener('click', () => {
    showToast('error', 'Month navigation is not available in this demo.');
  });

  document.getElementById('next-month')?.addEventListener('click', () => {
    showToast('error', 'Month navigation is not available in this demo.');
  });
}

function escapeHtml(unsafe) {
  return unsafe.replace(/[&<"'`=\/]/g, function (char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
      '`': '&#96;',
      '=': '&#x3D;'
    }[char];
  });
}

function renderApp() {
  if (state.auth.isAuthenticated) {
    renderDashboard();
    bindComposerEvents();
    bindDraftActions();
    bindCalendarActions();
  } else {
    renderLoginScreen();
  }
  renderToasts();
}

renderApp();
