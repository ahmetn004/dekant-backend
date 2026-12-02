const COMMON_PASSWORDS = new Set([
  'password123', 'password1234', 'qwerty12345', 'admin12345', 'letmein123',
  'welcome1234', '123456789a', 'password1a'
]);

function validatePassword(password) {
  if (typeof password !== 'string') return 'Password must be a string';
  if (password.length < 10) return 'Password must be at least 10 characters';
  if (!/[A-Z]/.test(password)) return 'Password must include an upper-case letter';
  if (!/[a-z]/.test(password)) return 'Password must include a lower-case letter';
  if (!/\d/.test(password)) return 'Password must include a number';
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return 'Password is too common';
  return null;
}

module.exports = { validatePassword };
