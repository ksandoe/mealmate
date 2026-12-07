// Profile view: view/edit credentials (username, email, password,
// optional phone), dietary preferences incl. custom tags, and
// equipment preferences. Includes Log Out.

import { getAccount, saveAccount } from '../services/api.js';
import {
  state,
  escapeHtml,
  normalizeName,
  showFieldError,
  showAppError,
  registerViewRefresh,
  clearSession,
  showShell,
  showView
} from '../state.js';

const PRESET_DIET_TAGS = ['vegetarian', 'gluten-free', 'nut-free'];
const EQUIPMENT_OPTIONS = ['microwave', 'air-fryer', 'stove'];

const renderDietaryPrefs = () => {
  const list = document.getElementById('dietary-pref-list');
  const prefs = state.user.savedDietaryPreferences;
  list.innerHTML = prefs.length === 0
    ? '<p class="view-hint">No dietary preferences saved.</p>'
    : prefs.map((tag, index) => `
        <span class="chip chip--pref">
          ${escapeHtml(tag)}
          <button type="button" data-index="${index}" aria-label="Remove ${escapeHtml(tag)}">&times;</button>
        </span>
      `).join('');

  list.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', async () => {
      const updated = prefs.filter((_, i) => i !== Number(btn.dataset.index));
      await persistPrefs({ savedDietaryPreferences: updated });
    });
  });
};

const renderEquipmentPrefs = () => {
  const list = document.getElementById('equipment-pref-list');
  const current = state.user.equipmentPreferences.split(',').map(s => s.trim()).filter(Boolean);
  list.innerHTML = EQUIPMENT_OPTIONS.map(opt => `
    <label class="checkbox-label">
      <input type="checkbox" name="pref-equipment" value="${opt}" ${current.includes(opt) ? 'checked' : ''}>
      ${opt === 'air-fryer' ? 'Air Fryer' : opt[0].toUpperCase() + opt.slice(1)}
    </label>
  `).join('');

  list.querySelectorAll('input').forEach(cb => {
    cb.addEventListener('change', async () => {
      const selected = [...list.querySelectorAll('input:checked')].map(c => c.value);
      await persistPrefs({ equipmentPreferences: selected.join(',') });
    });
  });
};

const persistPrefs = async (updates) => {
  try {
    state.user = await saveAccount(state.user.userId, updates);
    renderDietaryPrefs();
    renderEquipmentPrefs();
  } catch (err) {
    showAppError(err);
  }
};

const renderProfile = async () => {
  try {
    state.user = await getAccount(state.user.userId);
  } catch { /* keep cached user */ }
  document.getElementById('acct-username').value = state.user.username;
  document.getElementById('acct-email').value = state.user.email;
  document.getElementById('acct-phone').value = state.user.phoneNumber;
  document.getElementById('acct-password').value = '';
  renderDietaryPrefs();
  renderEquipmentPrefs();
};

export const setupProfile = () => {
  const form = document.getElementById('account-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('acct-username').value.trim();
    const email = document.getElementById('acct-email').value.trim();
    const phoneNumber = document.getElementById('acct-phone').value.trim();
    const password = document.getElementById('acct-password').value;

    if (!username || !email.includes('@')) {
      showFieldError('account-error', 'A username and a valid email are required.');
      return;
    }
    const updates = { username, email, phoneNumber: phoneNumber || null };
    if (password) {
      if (password.length < 6) {
        showFieldError('account-error', 'New password must be at least 6 characters.');
        return;
      }
      updates.password = password;
    }
    try {
      state.user = await saveAccount(state.user.userId, updates);
      showFieldError('account-error', '');
      alert('Account saved.');
    } catch (err) {
      showFieldError('account-error', err.message);
    }
  });

  document.getElementById('custom-diet-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('custom-diet-tag');
    const tag = normalizeName(input.value);
    if (!tag) return;
    const prefs = state.user.savedDietaryPreferences;
    if (!prefs.some(p => normalizeName(p) === tag)) {
      await persistPrefs({ savedDietaryPreferences: [...prefs, tag] });
    }
    input.value = '';
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    clearSession();
    showShell(false);
    showView('login');
  });

  registerViewRefresh('profile', renderProfile);
};
