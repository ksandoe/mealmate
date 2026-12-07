// Recipe Details view: photo, instructions, appliances, missing
// items, Macro/Calorie Tracker, save heart, and "Mark as Cooked"
// which deducts used ingredients from the pantry. Unspecified
// quantities trigger the all-red confirmation modal (spec rule).

import { getRecipe, addGroceryItem, cookRecipe, saveRecipe, unsaveRecipe } from '../services/api.js';
import {
  state,
  escapeHtml,
  normalizeName,
  showAppError,
  showView,
  registerViewRefresh,
  confirmDanger
} from '../state.js';
import { matchRecipe } from './find-meals.js';
import { refreshPantry } from './manage-food.js';

const pantryRowsFor = (recipe) => {
  const required = recipe.ingredients
    .filter(ing => !ing.isStaple)
    .map(ing => normalizeName(ing.name));
  return state.pantry.filter(item => required.includes(normalizeName(item.ingredientName)));
};

const renderDetail = async () => {
  const container = document.getElementById('recipe-detail-content');

  if (!state.selectedRecipeId) {
    container.innerHTML =
      '<p class="view-hint">No recipe selected. Pick one from the Find Meals results.</p>';
    return;
  }

  container.innerHTML = '<p class="view-hint">Loading...</p>';

  let recipe;
  try {
    recipe = await getRecipe(state.selectedRecipeId);
  } catch (err) {
    container.innerHTML = '<p class="view-hint">Could not load this recipe.</p>';
    showAppError(err);
    return;
  }

  const { matchPercent, missing } = matchRecipe(recipe, pantryRowsFor(recipe).map(i => i.ingredientName));
  const haveSet = new Set(state.pantry.map(i => normalizeName(i.ingredientName)));
  const n = recipe.nutrition || { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 };
  const isSaved = state.savedRecipeIds.has(recipe.recipeId);

  container.innerHTML = `
    <header class="detail-header">
      <img class="detail-photo" src="${escapeHtml(recipe.imageUrl)}"
           alt="Photo of ${escapeHtml(recipe.recipeName)}">
      <h3>${escapeHtml(recipe.recipeName)}
        <button type="button" id="detail-save" class="save-btn ${isSaved ? 'saved' : ''}"
                aria-label="${isSaved ? 'Unsave' : 'Save'} recipe">
          ${isSaved ? '&#10084;' : '&#9825;'}
        </button>
      </h3>
      <p class="meta">
        Prep ${recipe.prepTimeMinutes} min &middot; Cook ${recipe.cookTimeMinutes} min
        &middot; ~$${recipe.portionEstimatedCost.toFixed(2)} per portion
      </p>
      <p class="meta">
        Appliances: ${escapeHtml(recipe.requiredAppliances.join(', '))}
        &middot; Tags: ${recipe.dietaryTags.map(escapeHtml).join(', ') || 'none'}
      </p>
      <span class="match-percentage">${matchPercent}% match with your pantry</span>
    </header>

    <section class="macro-tracker" aria-label="Nutrition per serving">
      <h4>Calories &amp; Macros (per serving)</h4>
      <div class="macro-grid">
        <div class="macro"><span class="macro-value">${n.calories}</span><span class="macro-label">kcal</span></div>
        <div class="macro"><span class="macro-value">${n.proteinGrams}g</span><span class="macro-label">protein</span></div>
        <div class="macro"><span class="macro-value">${n.carbsGrams}g</span><span class="macro-label">carbs</span></div>
        <div class="macro"><span class="macro-value">${n.fatGrams}g</span><span class="macro-label">fat</span></div>
      </div>
    </section>

    <section>
      <h4>Ingredients</h4>
      <ul class="detail-ingredients">
        ${recipe.ingredients.map(ing => {
          const status = ing.isStaple
            ? '<span class="tag tag--staple">staple</span>'
            : haveSet.has(normalizeName(ing.name))
              ? '<span class="tag tag--have">in pantry</span>'
              : '<span class="tag tag--missing">missing</span>';
          return `<li>${escapeHtml(ing.name)} ${status}</li>`;
        }).join('')}
      </ul>
      ${missing.length > 0
        ? `<button id="add-missing" class="btn-secondary">
             Add ${missing.length} missing item${missing.length === 1 ? '' : 's'} to shopping list
           </button>`
        : ''}
    </section>

    <section>
      <h4>Instructions</h4>
      <p class="instructions">${escapeHtml(recipe.stepInstructions).replaceAll('\n', '<br>')}</p>
    </section>

    <button id="mark-cooked" class="btn-primary btn-block">Mark as Cooked</button>
  `;

  document.getElementById('detail-save').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const saved = state.savedRecipeIds.has(recipe.recipeId);
    try {
      if (saved) {
        await unsaveRecipe(state.user.userId, recipe.recipeId);
        state.savedRecipeIds.delete(recipe.recipeId);
      } else {
        await saveRecipe(state.user.userId, recipe.recipeId);
        state.savedRecipeIds.add(recipe.recipeId);
      }
      btn.classList.toggle('saved', !saved);
      btn.innerHTML = !saved ? '&#10084;' : '&#9825;';
    } catch (err) {
      showAppError(err);
    }
  });

  const addMissingBtn = document.getElementById('add-missing');
  if (addMissingBtn) {
    addMissingBtn.addEventListener('click', async () => {
      addMissingBtn.disabled = true;
      try {
        await Promise.all(
          missing.map(name => addGroceryItem(state.user.userId, name))
        );
        showView('shopping');
      } catch (err) {
        showAppError(err);
        addMissingBtn.disabled = false;
      }
    });
  }

  // Mark as Cooked: deducts the recipe's non-staple ingredients from
  // the pantry. Red confirmation modal when any deducted item has an
  // unspecified quantity (spec rule).
  document.getElementById('mark-cooked').addEventListener('click', async () => {
    const used = pantryRowsFor(recipe);
    if (used.length === 0) {
      alert('None of this recipe\'s ingredients are in your pantry.');
      return;
    }

    const unspecified = used.filter(item => !item.quantityStatus);
    if (unspecified.length > 0) {
      const ok = await confirmDanger({
        title: 'Mark as Cooked?',
        message:
          `${unspecified.length} ingredient(s) have no quantity ` +
          `(${unspecified.map(i => i.ingredientName).join(', ')}). ` +
          `They will be removed from your pantry anyway. Continue?`,
        confirmText: 'Cook & Remove'
      });
      if (!ok) return;
    }

    try {
      const { removed } = await cookRecipe(recipe.recipeId, state.user.userId);
      await refreshPantry();
      alert(removed.length > 0
        ? `Removed from pantry: ${removed.join(', ')}`
        : 'Marked as cooked.');
      renderDetail();
    } catch (err) {
      showAppError(err);
    }
  });
};

export const setupRecipeDetails = () => {
  document.getElementById('back-to-results').addEventListener('click', () => {
    showView('find-meals');
  });
  registerViewRefresh('recipe-details', renderDetail);
};
