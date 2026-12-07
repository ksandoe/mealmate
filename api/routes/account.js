// Account routes: view/edit user credentials and preferences.
// Replaces Spec-2's /api/profile routes.

const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('../db');
const { asyncHandler, badRequest, notFound, throwSupabase } = require('../helpers');

const router = express.Router();

const publicUser = (row) => {
  const { password_hash, ...user } = row;
  return user;
};

// GET /api/account/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('user_account')
    .select('*')
    .eq('user_id', req.params.id)
    .maybeSingle();
  if (error) throw throwSupabase(error);
  if (!data) throw notFound(`User ${req.params.id} not found`);
  res.json({ user: publicUser(data) });
}));

// PUT /api/account/:id - update credentials and/or preferences.
// Body fields (all optional):
//   username, email, phoneNumber, password,
//   savedDietaryPreferences (string[]), equipmentPreferences (string)
router.put('/:id', asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.username !== undefined) updates.username = String(req.body.username).trim();
  if (req.body.email !== undefined) updates.email = String(req.body.email).trim().toLowerCase();
  if (req.body.phoneNumber !== undefined) {
    updates.phone_number = req.body.phoneNumber ? String(req.body.phoneNumber).trim() : null;
  }
  if (req.body.password !== undefined) {
    if (String(req.body.password).length < 6) {
      throw badRequest('password must be at least 6 characters');
    }
    updates.password_hash = bcrypt.hashSync(String(req.body.password), 10);
  }
  if (req.body.savedDietaryPreferences !== undefined) {
    if (!Array.isArray(req.body.savedDietaryPreferences)) {
      throw badRequest('savedDietaryPreferences must be an array of strings');
    }
    updates.saved_dietary_preferences =
      req.body.savedDietaryPreferences.map(s => String(s).trim()).filter(Boolean);
  }
  if (req.body.equipmentPreferences !== undefined) {
    updates.equipment_preferences = String(req.body.equipmentPreferences);
  }
  if (Object.keys(updates).length === 0) {
    throw badRequest('No updatable fields provided');
  }

  const { data, error } = await supabase
    .from('user_account')
    .update(updates)
    .eq('user_id', req.params.id)
    .select()
    .maybeSingle();
  if (error) {
    if (error.code === '23505') {
      throw badRequest('That username or email is already taken.');
    }
    throw throwSupabase(error);
  }
  if (!data) throw notFound(`User ${req.params.id} not found`);
  res.json({ user: publicUser(data) });
}));

module.exports = router;
