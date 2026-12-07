// Auth routes: register + login against the user_account table.
// Passwords are bcrypt-hashed server-side. Sessions are demo-grade:
// login returns the user row and the client keeps it in localStorage
// (documented as a known limitation in the README).

const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('../db');
const { asyncHandler, badRequest, throwSupabase } = require('../helpers');

const router = express.Router();

const publicUser = (row) => {
  const { password_hash, ...user } = row;
  return user;
};

// POST /api/auth/register { username, email, password, phoneNumber? }
router.post('/register', asyncHandler(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const phoneNumber = req.body.phoneNumber ? String(req.body.phoneNumber).trim() : null;

  if (!username || !email || !password) {
    throw badRequest('username, email, and password are required');
  }
  if (password.length < 6) {
    throw badRequest('password must be at least 6 characters');
  }
  const { data, error } = await supabase
    .from('user_account')
    .insert({
      username,
      email,
      password_hash: bcrypt.hashSync(password, 10),
      phone_number: phoneNumber,
      saved_dietary_preferences: [],
      equipment_preferences: 'microwave,air-fryer,stove'
    })
    .select()
    .single();

  if (error) {
    // Unique violations on username/email -> friendly 400.
    if (error.code === '23505') {
      throw badRequest('That username or email is already taken.');
    }
    throw throwSupabase(error);
  }
  res.status(201).json({ user: publicUser(data) });
}));

// POST /api/auth/login { identifier, password }
// identifier may be a username or an email (spec: "Username or Email").
router.post('/login', asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) {
    throw badRequest('identifier and password are required');
  }

  // Strip PostgREST filter metacharacters so the identifier is a
  // plain literal inside .or().
  const literal = identifier.replace(/[%,.'"()\\]/g, '');
  const { data, error } = await supabase
    .from('user_account')
    .select('*')
    .or(`username.ilike.${literal},email.ilike.${literal.toLowerCase()}`);
  if (error) throw throwSupabase(error);

  const user = data && data[0];
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    const err = new Error('Invalid username/email or password');
    err.status = 401;
    throw err;
  }
  res.json({ user: publicUser(user) });
}));

module.exports = router;
