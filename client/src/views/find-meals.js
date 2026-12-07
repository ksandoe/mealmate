// Find Meals view (home): quick-tap chips + autocomplete search bar
// in the header, entered-ingredient list, recipe results feed with
// photos, portion costs, and save hearts. Closest match sorts first.

import { searchRecipes, getIngredientSuggestions } from '../services/api.js';
import {
  state,
  escapeHtml,
  normalizeName,
  showAppError,
  showView,
  registerViewRefresh
} from '../state.js';
import { recipeCardHtml, bindRecipeCards } from './recipe-cards.js';

// Quick-tap chips for the most common dorm ingredients.
const QUICK_TAP_ITEMS = ['eggs', 'milk', 'bread', 'chicken', 'rice', 'cheese'];

// Client-side copy of the matching rule, used by Recipe Details to
// compute what the pantry is missing for one recipe.
export const matchRecipe = (recipe, availableNames) => {
  const available = new Set(availableNames.map(normalizeName));
  const required = recipe.ingredients.filter(ing => !ing.isStaple);
  const missing = required
    .filter(ing => !available.has(normalizeName(ing.name)))
    .map(ing => ing.name);
  const matchPercent = required.length === 0
    ? 100
    : Math.round(((required.length - missing.length) / required.length) * 100);
  return { recipe, matchPercent, missing };
};

const addSearchIngredient = (name) => {
  const trimmed = name.trim();
  if (!trimmed) return;
  if (!state.searchIngredients.some(ing => normalizeName(ing) === normalizeName(trimmed))) {
    state.searchIngredients.push(trimmed);
    renderIngredientList();
  }
};

const renderIngredientList = () => {
  const list = document.getElementById('ingredient-list');
  if (state.searchIngredients.length === 0) {
    list.innerHTML = '<p class="view-hint">No ingredients entered - search matches your pantry.</p>';
    return;
  }
  list.innerHTML = state.searchIngredients.map((ing, index) => `
    <div class="ingredient-item">
      <span>${escapeHtml(ing)}</span>
      <button type="button" data-index="${index}">Remove</button>
    </div>
  `).join('');

  list.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      state.searchIngredients.splice(Number(btn.dataset.index), 1);
      renderIngredientList();
    });
  });
};

const renderResults = () => {
  const container = document.getElementById('recipe-results');
  if (state.lastResults.length === 0) {
    container.innerHTML =
      '<p class="view-hint">No recipes matched. Try fewer ingredients or loosen your filters.</p>';
    return;
  }
  container.innerHTML = state.lastResults.map(r => recipeCardHtml(r.recipe, r)).join('');
  bindRecipeCards(container);
};

const runSearch = async (searchBtn) => {
  searchBtn.disabled = true;
  searchBtn.textContent = 'Searching...';
  try {
    // Empty ingredient box = match against the user's pantry instead.
    state.lastResults = await searchRecipes({
      ingredients: state.searchIngredients,
      userId: state.user.userId,
      filters: state.filters
    });
    renderResults();
  } catch (err) {
    showAppError(err);
  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = 'Search Recipes';
  }
};

// ---- header: global search bar + autocomplete + quick-tap chips ----

const renderQuickTaps = () => {
  const container = document.getElementById('quick-taps');
  container.innerHTML = QUICK_TAP_ITEMS.map(name =>
    `<button type="button" class="chip" data-name="${escapeHtml(name)}">+ ${escapeHtml(name)}</button>`
  ).join('');
  container.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => addSearchIngredient(chip.dataset.name));
  });
};

// Closest-match autocomplete: prefix matches first, then substring.
const autocompleteMatches = (text) => {
  const q = normalizeName(text);
  if (!q) return [];
  const starts = [];
  const contains = [];
  for (const name of state.suggestions) {
    const n = normalizeName(name);
    if (n.startsWith(q)) starts.push(name);
    else if (n.includes(q)) contains.push(name);
  }
  return [...starts, ...contains].slice(0, 6);
};

const setupGlobalSearch = () => {
  const input = document.getElementById('global-search');
  const listEl = document.getElementById('autocomplete-list');

  const closeList = () => { listEl.hidden = true; };

  input.addEventListener('input', () => {
    const matches = autocompleteMatches(input.value);
    if (matches.length === 0) {
      closeList();
      return;
    }
    listEl.innerHTML = matches.map(name =>
      `<button type="button" class="autocomplete-item" data-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`
    ).join('');
    listEl.hidden = false;
    listEl.querySelectorAll('.autocomplete-item').forEach(item => {
      item.addEventListener('mousedown', (e) => {
        e.preventDefault();           // keep focus before blur hides the list
        addSearchIngredient(item.dataset.name);
        input.value = '';
        closeList();
        showView('find-meals');
      });
    });
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      addSearchIngredient(input.value);
      input.value = '';
      closeList();
      showView('find-meals');
    }
    if (e.key === 'Escape') closeList();
  });
  input.addEventListener('blur', () => setTimeout(closeList, 150));
};

export const setupFindMeals = () => {
  const searchBtn = document.getElementById('search-recipes');
  searchBtn.addEventListener('click', () => runSearch(searchBtn));

  renderQuickTaps();
  setupGlobalSearch();
  registerViewRefresh('find-meals', renderIngredientList);
  renderIngredientList();

  // Load the autocomplete vocabulary once (non-blocking).
  getIngredientSuggestions()
    .then(names => { state.suggestions = names; })
    .catch(() => {});   // autocomplete is best-effort
};
