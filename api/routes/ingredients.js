// Ingredient suggestion route: powers the quick-search autocomplete
// and quick-tap chips on the Find Meals screen. Returns the distinct
// non-staple ingredient names used by preset recipes.

const express = require('express');
const supabase = require('../db');
const { asyncHandler, throwSupabase } = require('../helpers');

const router = express.Router();

// GET /api/ingredients/suggestions
router.get('/suggestions', asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('recipe_ingredient')
    .select('ingredient_name, is_staple');
  if (error) throw throwSupabase(error);

  const names = [...new Set(data.map(row => row.ingredient_name))].sort();
  res.json({ ingredients: names });
}));

module.exports = router;
