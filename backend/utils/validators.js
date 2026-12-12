const isValidEmail = (email) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const validatePassword = (password) =>
  typeof password === 'string' && password.length >= 6;

const validateRequiredString = (value, minLength = 1) =>
  typeof value === 'string' && value.trim().length >= minLength;

module.exports = { isValidEmail, validatePassword, validateRequiredString };
