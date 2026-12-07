// Auth views: Login + Create Account screens.

import { login, register } from '../services/api.js';
import { showFieldError, showView } from '../state.js';

// Called by index.js after a successful login/register.
let onAuthenticated = () => {};
export const setAuthCallback = (fn) => { onAuthenticated = fn; };

export const setupAuth = () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  document.getElementById('go-create-account').addEventListener('click', () => {
    showFieldError('login-error', '');
    showView('create-account');
  });
  document.getElementById('go-login').addEventListener('click', () => {
    showFieldError('register-error', '');
    showView('login');
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;

    if (!identifier || !password) {
      showFieldError('login-error', 'Enter your username/email and password.');
      return;
    }
    try {
      const user = await login(identifier, password);
      showFieldError('login-error', '');
      loginForm.reset();
      onAuthenticated(user);
    } catch (err) {
      showFieldError('login-error', err.message);
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const phoneNumber = document.getElementById('reg-phone').value.trim() || null;

    if (!username || !email || !password) {
      showFieldError('register-error', 'Username, email, and password are required.');
      return;
    }
    if (!email.includes('@')) {
      showFieldError('register-error', 'Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      showFieldError('register-error', 'Password must be at least 6 characters.');
      return;
    }
    try {
      const user = await register({ username, email, password, phoneNumber });
      showFieldError('register-error', '');
      registerForm.reset();
      onAuthenticated(user);
    } catch (err) {
      showFieldError('register-error', err.message);
    }
  });
};
