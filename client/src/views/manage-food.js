// Manage Food view: Add Ingredient -> Food Inventory, alphabetical
// default sort with a category filter, and "Clear All" behind the
// all-red confirmation modal. "Mark as Cooked" moved to Recipe
// Details per Spec 3.

import {
  getPantry,
  addPantryItem,
  deletePantryItem,
  clearPantry
} from '../services/api.js';
import {
  state,
  escapeHtml,
  showFieldError,
  showAppError,
  confirmDanger
} from '../state.js';

const renderPantryList = () => {
  const list = document.getElementById('pantry-list');
  const category = state.pantryCategoryFilter;
  const items = [...state.pantry]
    .filter(item => !category || item.foodCategory === category)
    .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName));   // alphabetical default

  if (items.length === 0) {
    list.innerHTML = `<p class="view-hint">${category
      ? `No ${escapeHtml(category)} items.` : 'Your pantry is empty. Add something above.'}</p>`;
    return;
  }

  list.innerHTML = items.map(item => `
    <div class="ingredient-item">
      <span>${escapeHtml(item.ingredientName)}${item.quantityStatus
        ? ` <span class="quantity">&mdash; ${escapeHtml(item.quantityStatus)}</span>` : ''}
        <span class="category-tag">${escapeHtml(item.foodCategory)}</span></span>
      <button type="button" data-id="${item.pantryItemId}">Remove</button>
    </div>
  `).join('');

  list.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await deletePantryItem(btn.dataset.id);
        state.pantry = state.pantry.filter(i => i.pantryItemId !== btn.dataset.id);
        renderPantryList();
      } catch (err) {
        showAppError(err);
      }
    });
  });
};

// Re-fetch pantry state from the API.
export const refreshPantry = async () => {
  state.pantry = await getPantry(state.user.userId);
  renderPantryList();
};

export const setupManageFood = () => {
  const form = document.getElementById('pantry-form');
  const nameInput = document.getElementById('pantry-ingredient-name');
  const quantityInput = document.getElementById('pantry-ingredient-quantity');
  const categoryInput = document.getElementById('pantry-ingredient-category');
  const categoryFilter = document.getElementById('pantry-category-filter');

  categoryFilter.addEventListener('change', () => {
    state.pantryCategoryFilter = categoryFilter.value;
    renderPantryList();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
      showFieldError('pantry-error', 'Enter an ingredient name first.');
      return;
    }
    showFieldError('pantry-error', '');
    try {
      // Server merges duplicates by name (case-insensitive).
      await addPantryItem(
        state.user.userId,
        name,
        quantityInput.value.trim() || null,
        categoryInput.value
      );
      nameInput.value = '';
      quantityInput.value = '';
      await refreshPantry();
    } catch (err) {
      showAppError(err);
    }
  });

  // Spec 3: Clear All triggers the all-red confirmation modal.
  document.getElementById('clear-pantry').addEventListener('click', async () => {
    if (state.pantry.length === 0) return;
    const ok = await confirmDanger({
      title: 'Clear Entire Pantry?',
      message: `This will permanently remove all ${state.pantry.length} item(s) from your pantry. This cannot be undone.`,
      confirmText: 'Clear All'
    });
    if (!ok) return;
    try {
      await clearPantry(state.user.userId);
      state.pantry = [];
      renderPantryList();
    } catch (err) {
      showAppError(err);
    }
  });

  renderPantryList();
};
