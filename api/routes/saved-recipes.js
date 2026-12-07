// Saved recipe routes: bookmarks backing the Saved Recipes tab.

const express = require('express');
const supabase = require('../db');
const { asyncHandler, badRequest, throwSupabase } = require('../helpers');

const router = express.Router();

const requireUserId = (req) => {
  const userId = req.query.userId || req.body?.userId;
  if (!userId) throw badRequest('userId is required');
  return userId;
};

// GET /api/saved-recipes?userId=<uuid> - saved recipes w/ full recipe data
router.get('/', asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('saved_recipe')
    .select('recipe_id, created_at, preset_recipe(*, nutritional_data(*), recipe_ingredient(*))')
    .eq('user_id', requireUserId(req))
    .order('created_at', { ascending: false });
  if (error) throw throwSupabase(error);
  res.json({ saved: data.map(row => ({ ...row.preset_recipe, saved_at: row.created_at })) });
}));

// POST /api/saved-recipes { userId, recipeId } - idempotent bookmark
router.post('/', asyncHandler(async (req, res) => {
  const userId = requireUserId(req);
  const recipeId = req.body.recipeId;
  if (!recipeId) throw badRequest('recipeId is required');

  const { error } = await supabase
    .from('saved_recipe')
    .upsert({ user_id: userId, recipe_id: recipeId }, { onConflict: 'user_id,recipe_id' });
  if (error) throw throwSupabase(error);
  res.status(201).json({ message: 'Recipe saved' });
}));

// DELETE /api/saved-recipes/:recipeId?userId=<uuid>
router.delete('/:recipeId', asyncHandler(async (req, res) => {
  const { error } = await supabase
    .from('saved_recipe')
    .delete()
    .eq('user_id', requireUserId(req))
    .eq('recipe_id', req.params.recipeId);
  if (error) throw throwSupabase(error);
  res.json({ message: 'Recipe unsaved' });
}));

module.exports = router;
