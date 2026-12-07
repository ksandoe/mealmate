// Recipe routes: list/search/detail + Mark as Cooked deduction.
// Spec 3: portion_estimated_cost replaces estimated_cost; the
// search supports ?exclude= for the Exclude Ingredients filter.

const express = require('express');
const supabase = require('../db');
const { asyncHandler, badRequest, notFound, throwSupabase } = require('../helpers');
const { matchRecipe, passesFilters, parseFilters, normalizeName } = require('../services/matching');

const router = express.Router();

const RECIPE_SELECT = '*, nutritional_data(*), recipe_ingredient(*)';

// GET /api/recipes/search?ingredients=a,b&userId=<uuid>
//   &maxCost=&maxCookTime=&dietary=&equipment=&exclude=
// IMPORTANT: registered before /:id so 'search' isn't read as an id.
router.get('/search', asyncHandler(async (req, res) => {
  let available = [];
  if (req.query.ingredients) {
    available = req.query.ingredients.split(',').map(s => s.trim()).filter(Boolean);
  } else if (req.query.userId) {
    // Fall back to the user's pantry when no ingredients are given.
    const { data, error } = await supabase
      .from('pantry_ingredient')
      .select('ingredient_name')
      .eq('user_id', req.query.userId);
    if (error) throw throwSupabase(error);
    available = data.map(row => row.ingredient_name);
  }

  const filters = parseFilters(req.query);
  const { data: recipes, error } = await supabase
    .from('preset_recipe')
    .select(RECIPE_SELECT);
  if (error) throw throwSupabase(error);

  const results = recipes
    .filter(recipe => passesFilters(recipe, filters))
    .map(recipe => matchRecipe(recipe, available))
    .sort((a, b) => b.matchPercent - a.matchPercent);

  res.json({ results });
}));

// POST /api/recipes/:id/cook { userId }
// "Mark as Cooked": deletes the recipe's non-staple ingredients from
// the user's pantry. Returns the names actually removed so the
// client can warn if nothing was deducted.
router.post('/:id/cook', asyncHandler(async (req, res) => {
  const userId = req.body?.userId;
  if (!userId) throw badRequest('userId is required');

  const { data: recipe, error: recipeError } = await supabase
    .from('preset_recipe')
    .select('recipe_ingredient(ingredient_name, is_staple)')
    .eq('recipe_id', req.params.id)
    .maybeSingle();
  if (recipeError) throw throwSupabase(recipeError);
  if (!recipe) throw notFound(`Recipe ${req.params.id} not found`);

  const usedNames = (recipe.recipe_ingredient || [])
    .filter(ing => !ing.is_staple)
    .map(ing => normalizeName(ing.ingredient_name));

  // Find which of the user's pantry rows match a used ingredient.
  const { data: pantryRows, error: pantryError } = await supabase
    .from('pantry_ingredient')
    .select('pantry_item_id, ingredient_name, quantity_status')
    .eq('user_id', userId);
  if (pantryError) throw throwSupabase(pantryError);

  const used = new Set(usedNames);
  const matched = pantryRows.filter(row => used.has(normalizeName(row.ingredient_name)));

  if (matched.length > 0) {
    const { error: deleteError } = await supabase
      .from('pantry_ingredient')
      .delete()
      .in('pantry_item_id', matched.map(row => row.pantry_item_id));
    if (deleteError) throw throwSupabase(deleteError);
  }

  // Rows with no quantity_status let the client decide whether a
  // confirmation warning was needed (red modal rule).
  res.json({
    removed: matched.map(row => row.ingredient_name),
    removedUnspecified: matched.filter(row => !row.quantity_status)
      .map(row => row.ingredient_name)
  });
}));

// GET /api/recipes/:id - single recipe with nutrition + ingredients
router.get('/:id', asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('preset_recipe')
    .select(RECIPE_SELECT)
    .eq('recipe_id', req.params.id)
    .maybeSingle();
  if (error) throw throwSupabase(error);
  if (!data) throw notFound(`Recipe ${req.params.id} not found`);
  res.json({ recipe: data });
}));

// GET /api/recipes?maxCost=&maxCookTime=&dietary=&equipment=&exclude=
router.get('/', asyncHandler(async (req, res) => {
  const filters = parseFilters(req.query);
  const { data, error } = await supabase
    .from('preset_recipe')
    .select(RECIPE_SELECT)
    .order('recipe_name');
  if (error) throw throwSupabase(error);

  res.json({ recipes: data.filter(recipe => passesFilters(recipe, filters)) });
}));

module.exports = router;
