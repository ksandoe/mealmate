// Saved Recipes view: the user's bookmarked recipes (bottom nav tab).

import { getSavedRecipes } from '../services/api.js';
import {
  state,
  showAppError,
  registerViewRefresh
} from '../state.js';
import { recipeCardHtml, bindRecipeCards } from './recipe-cards.js';

const renderSaved = async () => {
  const container = document.getElementById('saved-results');
  container.innerHTML = '<p class="view-hint">Loading...</p>';
  try {
    const saved = await getSavedRecipes(state.user.userId);
    state.savedRecipeIds = new Set(saved.map(r => r.recipeId));
    container.innerHTML = saved.length === 0
      ? '<p class="view-hint">No saved recipes yet. Tap the heart on any recipe card to save it.</p>'
      : saved.map(recipe => recipeCardHtml(recipe)).join('');
    bindRecipeCards(container, { onSaveChange: renderSaved });
  } catch (err) {
    container.innerHTML = '<p class="view-hint">Could not load saved recipes.</p>';
    showAppError(err);
  }
};

export const setupSavedRecipes = () => {
  registerViewRefresh('saved-recipes', renderSaved);
};
