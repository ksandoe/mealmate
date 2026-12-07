// Pantry routes: per-user ingredient inventory.
// Spec 3 changes: user_id FK, food_category column with optional
// ?category= filter, alphabetical default sort.
// "Combining Duplicates": name match merges rows, no duplicates.

const express = require('express');
const supabase = require('../db');
const { asyncHandler, badRequest, throwSupabase } = require('../helpers');
const { normalizeName } = require('../services/matching');

const router = express.Router();

const requireUserId = (req) => {
  const userId = req.query.userId || req.body?.userId;
  if (!userId) throw badRequest('userId is required');
  return userId;
};

// GET /api/pantry?userId=<uuid>&category=<name>
// Alphabetical by default (spec: pantry sorts alphabetically).
router.get('/', asyncHandler(async (req, res) => {
  let query = supabase
    .from('pantry_ingredient')
    .select('*')
    .eq('user_id', requireUserId(req))
    .order('ingredient_name');
  if (req.query.category) {
    query = query.eq('food_category', req.query.category);
  }
  const { data, error } = await query;
  if (error) throw throwSupabase(error);
  res.json({ pantry: data });
}));

// POST /api/pantry { userId, ingredientName, quantityStatus?, foodCategory? }
router.post('/', asyncHandler(async (req, res) => {
  const userId = requireUserId(req);
  const ingredientName = String(req.body.ingredientName || '').trim();
  const quantityStatus = req.body.quantityStatus ?? null;
  const foodCategory = req.body.foodCategory ? String(req.body.foodCategory).trim() : 'Other';
  if (!ingredientName) throw badRequest('ingredientName is required');

  // Duplicate merge: case-insensitive name lookup, then update or insert.
  const { data: existing, error: findError } = await supabase
    .from('pantry_ingredient')
    .select('*')
    .eq('user_id', userId)
    .ilike('ingredient_name', normalizeName(ingredientName))
    .maybeSingle();
  if (findError) throw throwSupabase(findError);

  if (existing) {
    const { data, error } = await supabase
      .from('pantry_ingredient')
      .update({
        quantity_status: quantityStatus ?? existing.quantity_status,
        food_category: foodCategory !== 'Other' ? foodCategory : existing.food_category
      })
      .eq('pantry_item_id', existing.pantry_item_id)
      .select()
      .single();
    if (error) throw throwSupabase(error);
    return res.status(200).json({ item: data, merged: true });
  }

  const { data, error } = await supabase
    .from('pantry_ingredient')
    .insert({
      user_id: userId,
      ingredient_name: ingredientName,
      quantity_status: quantityStatus,
      food_category: foodCategory
    })
    .select()
    .single();
  if (error) throw throwSupabase(error);
  res.status(201).json({ item: data, merged: false });
}));

// DELETE /api/pantry/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  const { error } = await supabase
    .from('pantry_ingredient')
    .delete()
    .eq('pantry_item_id', req.params.id);
  if (error) throw throwSupabase(error);
  res.json({ message: 'Ingredient removed' });
}));

// DELETE /api/pantry?userId=<uuid> - "Clear All"
router.delete('/', asyncHandler(async (req, res) => {
  const userId = requireUserId(req);
  const { error } = await supabase
    .from('pantry_ingredient')
    .delete()
    .eq('user_id', userId);
  if (error) throw throwSupabase(error);
  res.json({ message: 'Pantry cleared' });
}));

module.exports = router;
