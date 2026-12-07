// MealMate client entry point - restores the session, wires the
// DoorDash-style shell (top header + bottom nav), and sets up views.

import { showView, showAppError, showShell, saveSession, loadSession, state } from './state.js';
import { getAccount, getPantry, getGroceryList, getDeals, getSavedRecipes } from './services/api.js';
import { setupAuth, setAuthCallback } from './views/auth.js';
import { setupFindMeals } from './views/find-meals.js';
import { setupRecipeDetails } from './views/recipe-details.js';
import { setupFilters } from './views/filters.js';
import { setupManageFood } from './views/manage-food.js';
import { setupShopping } from './views/shopping.js';
import { setupSavedRecipes } from './views/saved-recipes.js';
import { setupProfile } from './views/profile.js';

const setupNavigation = () => {
  document.querySelectorAll('.bottom-nav button, .header-icon-btn[data-view]')
    .forEach(button => {
      button.addEventListener('click', () => showView(button.dataset.view));
    });
};

// Pull user-owned rows after login.
const loadUserState = async () => {
  const userId = state.user.userId;
  [state.pantry, state.shoppingList, state.deals] = await Promise.all([
    getPantry(userId),
    getGroceryList(userId),
    getDeals()
  ]);
  try {
    const saved = await getSavedRecipes(userId);
    state.savedRecipeIds = new Set(saved.map(r => r.recipeId));
  } catch { /* saved list is best-effort on first paint */ }

  // Apply the account's saved dietary/equipment prefs to the filters.
  state.filters.dietary = [...state.user.savedDietaryPreferences];
  state.filters.equipment = state.user.equipmentPreferences
    .split(',').map(s => s.trim()).filter(Boolean);
};

const enterApp = async (user) => {
  saveSession(user);
  try {
    await loadUserState();
  } catch (err) {
    showAppError(err);
  }
  showShell(true);
  showView('find-meals');
};

const init = async () => {
  setupNavigation();
  setupAuth();
  setupFindMeals();
  setupRecipeDetails();
  setupFilters();
  setupManageFood();
  setupShopping();
  setupSavedRecipes();
  setupProfile();
  setAuthCallback(enterApp);

  // Restore a persisted session; refresh the account from the API.
  const cached = loadSession();
  if (cached) {
    try {
      const fresh = await getAccount(cached.userId);
      await enterApp(fresh);
      return;
    } catch {
      // API unreachable or account gone - fall back to cached user.
      await enterApp(cached);
      return;
    }
  }
  showShell(false);
  showView('login');
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
