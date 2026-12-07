// Shared application state and small helpers for MealMate views.

const SESSION_KEY = 'mealmate_user';

export const state = {
  currentView: 'login',
  user: null,                          // authenticated user_account row
  searchIngredients: [],
  suggestions: [],                     // autocomplete source
  filters: {
    maxBudget: '',
    maxCookTime: '',
    dietary: [],
    equipment: ['microwave', 'air-fryer', 'stove'],
    exclude: []
  },
  pantry: [],
  pantryCategoryFilter: '',
  shoppingList: [],
  deals: [],
  savedRecipeIds: new Set(),
  lastResults: [],
  selectedRecipeId: null
};

// ---- session persistence (demo-grade; see README known issues) ----

export const saveSession = (user) => {
  state.user = user;
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
};

export const loadSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    state.user = raw ? JSON.parse(raw) : null;
  } catch {
    state.user = null;
  }
  return state.user;
};

export const clearSession = () => {
  state.user = null;
  localStorage.removeItem(SESSION_KEY);
};

// Escape user-supplied text before injecting it into innerHTML.
export const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

// Case-insensitive name comparison used across views.
export const normalizeName = (name) => String(name).trim().toLowerCase();

// Find the best deal for an item name, if one exists.
export const findDeal = (itemName) =>
  state.deals.find(deal => normalizeName(deal.itemName) === normalizeName(itemName));

// Show a validation message under a form field.
export const showFieldError = (elementId, message) => {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
};

// App-level error banner for API failures.
export const showAppError = (err) => {
  console.error(err);
  const el = document.getElementById('app-error');
  if (!el) return;
  el.textContent = `Something went wrong: ${err.message}. Is the API reachable?`;
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 6000);
};

// ---- all-red confirmation modal ----
// Used by "Mark as Cooked" (unspecified quantities) and "Clear All".
// Returns a Promise<boolean>: true if the user confirmed.

export const confirmDanger = ({ title, message, confirmText = 'Confirm' }) =>
  new Promise((resolve) => {
    const overlay = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    const confirmBtn = document.getElementById('confirm-accept');
    const cancelBtn = document.getElementById('confirm-cancel');
    confirmBtn.textContent = confirmText;

    const done = (result) => {
      overlay.hidden = true;
      confirmBtn.removeEventListener('click', onConfirm);
      cancelBtn.removeEventListener('click', onCancel);
      overlay.removeEventListener('click', onOverlay);
      resolve(result);
    };
    const onConfirm = () => done(true);
    const onCancel = () => done(false);
    const onOverlay = (e) => { if (e.target === overlay) done(false); };

    confirmBtn.addEventListener('click', onConfirm);
    cancelBtn.addEventListener('click', onCancel);
    overlay.addEventListener('click', onOverlay);
    overlay.hidden = false;
    confirmBtn.focus();
  });

// ---- view switching ----

// Views can register a refresh callback run each time they are shown.
const viewRefreshers = new Map();
export const registerViewRefresh = (viewName, fn) => viewRefreshers.set(viewName, fn);

// Switch the active view (and matching nav button) by section id.
export const showView = (viewName) => {
  state.currentView = viewName;
  document.querySelectorAll('.view').forEach(view => {
    view.classList.toggle('active', view.id === viewName);
  });
  document.querySelectorAll('.bottom-nav button, .header-icon-btn[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  const refresh = viewRefreshers.get(viewName);
  if (refresh) refresh();
};

// Show/hide the authenticated app shell vs. the login screens.
export const showShell = (authenticated) => {
  document.getElementById('app-shell').hidden = !authenticated;
  document.getElementById('login').classList.toggle('active', !authenticated);
};
