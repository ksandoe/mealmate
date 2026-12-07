// Shared recipe card rendering + interactions (Find Meals results,
// Saved Recipes list). Cards show the dish photo, portion-accurate
// cost, cook time, match %, missing items, and a save/unsave heart.

import { saveRecipe, unsaveRecipe } from '../services/api.js';
import { state, escapeHtml, showAppError, showView } from '../state.js';

export const recipeCardHtml = (recipe, { matchPercent = null, missing = [] } = {}) => `
  <article class="recipe-card" data-recipe-id="${recipe.recipeId}" tabindex="0">
    <img class="recipe-photo" src="${escapeHtml(recipe.imageUrl)}"
         alt="Photo of ${escapeHtml(recipe.recipeName)}" loading="lazy">
    <div class="recipe-card-body">
      <h3>${escapeHtml(recipe.recipeName)}</h3>
      <p class="meta">
        ~$${recipe.portionEstimatedCost.toFixed(2)} &middot;
        ${recipe.cookTimeMinutes} min cook &middot;
        ${escapeHtml(recipe.requiredAppliances.join(', '))}
      </p>
      ${matchPercent !== null ? `<span class="match-percentage">${matchPercent}% match</span>` : ''}
      ${missing.length > 0
        ? `<p class="missing">Missing: ${missing.map(escapeHtml).join(', ')}</p>`
        : matchPercent !== null ? '<p class="missing missing--none">You have everything!</p>' : ''}
    </div>
    <button type="button" class="save-btn ${state.savedRecipeIds.has(recipe.recipeId) ? 'saved' : ''}"
            data-recipe-id="${recipe.recipeId}"
            aria-label="${state.savedRecipeIds.has(recipe.recipeId) ? 'Unsave' : 'Save'} ${escapeHtml(recipe.recipeName)}">
      ${state.savedRecipeIds.has(recipe.recipeId) ? '&#10084;' : '&#9825;'}
    </button>
  </article>
`;

// Wires card click -> Recipe Details, heart click -> save/unsave.
export const bindRecipeCards = (container, { onSaveChange } = {}) => {
  container.querySelectorAll('.recipe-card').forEach(card => {
    const openDetails = () => {
      state.selectedRecipeId = card.dataset.recipeId;
      showView('recipe-details');
    };
    card.addEventListener('click', (e) => {
      if (e.target.closest('.save-btn')) return;
      openDetails();
    });
    card.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.save-btn')) {
        e.preventDefault();
        openDetails();
      }
    });
  });

  container.querySelectorAll('.save-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const recipeId = btn.dataset.recipeId;
      const isSaved = state.savedRecipeIds.has(recipeId);
      try {
        if (isSaved) {
          await unsaveRecipe(state.user.userId, recipeId);
          state.savedRecipeIds.delete(recipeId);
        } else {
          await saveRecipe(state.user.userId, recipeId);
          state.savedRecipeIds.add(recipeId);
        }
        btn.classList.toggle('saved', !isSaved);
        btn.innerHTML = !isSaved ? '&#10084;' : '&#9825;';
        if (onSaveChange) onSaveChange(recipeId, !isSaved);
      } catch (err) {
        showAppError(err);
      }
    });
  });
};
