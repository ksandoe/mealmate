// MealMate API service layer.
// All data access goes through the MealMate API — the client never
// talks to Supabase. In dev, Vite proxies /api to localhost:3001;
// in production, set VITE_API_URL to the deployed API (Lambda) URL.

// BASE is the API *origin* only; every route lives under /api.
// Accepts VITE_API_URL with or without a trailing /api or slash so
// either form of the deployed URL works.
const BASE = (import.meta.env.VITE_API_URL || '')
  .replace(/\/$/, '')
  .replace(/\/api$/, '');

const request = async (path, options = {}) => {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (HTTP ${res.status})`);
  }
  return body;
};

// ---- field mappers (snake_case DB rows -> camelCase client models) ----

const mapUser = (row) => ({
  userId: row.user_id,
  username: row.username,
  email: row.email,
  phoneNumber: row.phone_number || '',
  savedDietaryPreferences: row.saved_dietary_preferences || [],
  equipmentPreferences: row.equipment_preferences || ''
});

const mapPantryItem = (row) => ({
  pantryItemId: row.pantry_item_id,
  ingredientName: row.ingredient_name,
  quantityStatus: row.quantity_status,
  foodCategory: row.food_category || 'Other'
});

const mapGroceryItem = (row) => ({
  listItemId: row.list_item_id,
  itemName: row.item_name,
  isChecked: row.is_checked
});

const mapDeal = (row) => ({
  dealId: row.deal_id,
  storeName: row.store_name,
  itemName: row.item_name,
  salePrice: Number(row.sale_price),
  regularPrice: Number(row.regular_price),
  expirationDateString: row.expiration_date_string || ''
});

const mapRecipe = (row) => {
  // nutritional_data can come back as an object (1:1) or a 1-element array.
  const n = Array.isArray(row.nutritional_data)
    ? row.nutritional_data[0]
    : row.nutritional_data;
  return {
    recipeId: row.recipe_id,
    recipeName: row.recipe_name,
    imageUrl: row.image_url || '',
    stepInstructions: row.step_instructions,
    prepTimeMinutes: row.prep_time_minutes,
    cookTimeMinutes: row.cook_time_minutes,
    requiredAppliances: (row.required_appliances || '').split(',').map(s => s.trim()).filter(Boolean),
    dietaryTags: (row.dietary_tags || '').split(',').map(s => s.trim()).filter(Boolean),
    portionEstimatedCost: Number(row.portion_estimated_cost),
    nutrition: n
      ? { calories: n.calories, proteinGrams: n.protein_grams, carbsGrams: n.carbs_grams, fatGrams: n.fat_grams }
      : null,
    ingredients: (row.recipe_ingredient || []).map(ing => ({
      name: ing.ingredient_name,
      isStaple: ing.is_staple
    }))
  };
};

// ---- auth + account ----

export const login = async (identifier, password) => {
  const { user } = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password })
  });
  return mapUser(user);
};

export const register = async ({ username, email, password, phoneNumber }) => {
  const { user } = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password, phoneNumber })
  });
  return mapUser(user);
};

export const getAccount = async (userId) => {
  const { user } = await request(`/account/${userId}`);
  return mapUser(user);
};

export const saveAccount = async (userId, updates) => {
  const { user } = await request(`/account/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  });
  return mapUser(user);
};

// ---- recipes ----

const filterQuery = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.maxBudget) params.set('maxCost', filters.maxBudget);
  if (filters.maxCookTime) params.set('maxCookTime', filters.maxCookTime);
  if (filters.dietary?.length) params.set('dietary', filters.dietary.join(','));
  if (filters.equipment?.length) params.set('equipment', filters.equipment.join(','));
  if (filters.exclude?.length) params.set('exclude', filters.exclude.join(','));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

export const getRecipes = async (filters = {}) => {
  const { recipes } = await request(`/recipes${filterQuery(filters)}`);
  return recipes.map(mapRecipe);
};

export const getRecipe = async (recipeId) => {
  const { recipe } = await request(`/recipes/${recipeId}`);
  return mapRecipe(recipe);
};

// ingredients: array of names, or null to use the user's pantry.
export const searchRecipes = async ({ ingredients, userId, filters = {} }) => {
  const params = new URLSearchParams();
  if (ingredients && ingredients.length > 0) {
    params.set('ingredients', ingredients.join(','));
  } else if (userId) {
    params.set('userId', userId);
  }
  const qs = filterQuery(filters);
  const joiner = params.toString() && qs ? `?${params}&${qs.slice(1)}` : (params.toString() ? `?${params}` : qs);
  const { results } = await request(`/recipes/search${joiner}`);
  return results.map(r => ({
    recipe: mapRecipe(r.recipe),
    matchPercent: r.matchPercent,
    missing: r.missing || []
  }));
};

// "Mark as Cooked": deducts the recipe's ingredients from the pantry.
export const cookRecipe = async (recipeId, userId) =>
  request(`/recipes/${recipeId}/cook`, {
    method: 'POST',
    body: JSON.stringify({ userId })
  });

// ---- saved recipes ----

export const getSavedRecipes = async (userId) => {
  const { saved } = await request(`/saved-recipes?userId=${userId}`);
  return saved.map(mapRecipe);
};

export const saveRecipe = (userId, recipeId) =>
  request('/saved-recipes', {
    method: 'POST',
    body: JSON.stringify({ userId, recipeId })
  });

export const unsaveRecipe = (userId, recipeId) =>
  request(`/saved-recipes/${recipeId}?userId=${userId}`, { method: 'DELETE' });

// ---- pantry ----

export const getPantry = async (userId, category = '') => {
  const qs = category ? `&category=${encodeURIComponent(category)}` : '';
  const { pantry } = await request(`/pantry?userId=${userId}${qs}`);
  return pantry.map(mapPantryItem);
};

export const addPantryItem = async (userId, ingredientName, quantityStatus = null, foodCategory = 'Other') => {
  const { item } = await request('/pantry', {
    method: 'POST',
    body: JSON.stringify({ userId, ingredientName, quantityStatus, foodCategory })
  });
  return mapPantryItem(item);
};

export const deletePantryItem = (pantryItemId) =>
  request(`/pantry/${pantryItemId}`, { method: 'DELETE' });

export const clearPantry = (userId) =>
  request(`/pantry?userId=${userId}`, { method: 'DELETE' });

// ---- grocery list ----

export const getGroceryList = async (userId) => {
  const { items } = await request(`/grocery-list?userId=${userId}`);
  return items.map(mapGroceryItem);
};

export const addGroceryItem = async (userId, itemName) => {
  const { item } = await request('/grocery-list', {
    method: 'POST',
    body: JSON.stringify({ userId, itemName })
  });
  return mapGroceryItem(item);
};

export const setGroceryChecked = async (listItemId, isChecked) => {
  const { item } = await request(`/grocery-list/${listItemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ isChecked })
  });
  return mapGroceryItem(item);
};

export const deleteGroceryItem = (listItemId) =>
  request(`/grocery-list/${listItemId}`, { method: 'DELETE' });

export const checkout = async (userId) =>
  request('/grocery-list/checkout', {
    method: 'POST',
    body: JSON.stringify({ userId })
  });

// ---- deals + ingredient suggestions ----

export const getDeals = async () => {
  const { deals } = await request('/deals');
  return deals.map(mapDeal);
};

export const getIngredientSuggestions = async () => {
  const { ingredients } = await request('/ingredients/suggestions');
  return ingredients;
};
