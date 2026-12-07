// Filters view: Budget, Cooking Time, Dietary/Allergy, Cooking
// Equipment, plus the new Exclude Ingredients list and a Back
// button returning to the home results.

import { saveAccount } from '../services/api.js';
import {
  state,
  escapeHtml,
  normalizeName,
  showFieldError,
  showAppError,
  showView
} from '../state.js';

const renderExclusions = () => {
  const list = document.getElementById('exclusion-list');
  if (state.filters.exclude.length === 0) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = state.filters.exclude.map((name, index) => `
    <span class="chip chip--exclude">
      ${escapeHtml(name)}
      <button type="button" data-index="${index}" aria-label="Remove exclusion">&times;</button>
    </span>
  `).join('');

  list.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.exclude.splice(Number(btn.dataset.index), 1);
      renderExclusions();
    });
  });
};

export const setupFilters = () => {
  const form = document.getElementById('filters-form');
  const saved = document.getElementById('filters-saved');
  const excludeInput = document.getElementById('exclude-ingredient');

  document.getElementById('filters-back').addEventListener('click', () => {
    showView('find-meals');
  });

  const addExclusion = () => {
    const name = excludeInput.value.trim();
    if (!name) return;
    if (!state.filters.exclude.some(e => normalizeName(e) === normalizeName(name))) {
      state.filters.exclude.push(name);
      renderExclusions();
    }
    excludeInput.value = '';
  };

  document.getElementById('add-exclusion').addEventListener('click', addExclusion);
  excludeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addExclusion(); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    state.filters.maxBudget = document.getElementById('budget-filter').value;
    state.filters.maxCookTime = document.getElementById('time-filter').value;
    state.filters.dietary = [...form.querySelectorAll('input[name="dietary"]:checked')]
      .map(cb => cb.value);
    state.filters.equipment = [...form.querySelectorAll('input[name="equipment"]:checked')]
      .map(cb => cb.value);

    // Persist dietary + equipment choices on the account.
    const updates = {
      savedDietaryPreferences: state.filters.dietary,
      equipmentPreferences: state.filters.equipment.join(',')
    };
    state.user = { ...state.user, ...updates };

    try {
      await saveAccount(state.user.userId, updates);
      saved.hidden = false;
      setTimeout(() => { saved.hidden = true; }, 2500);
    } catch (err) {
      showAppError(err);
    }
  });

  renderExclusions();
};
