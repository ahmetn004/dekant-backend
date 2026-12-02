const required = [
  'NODE_ENV', 'PORT', 'MONGODB_URI', 'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET', 'ACCESS_TOKEN_EXPIRES', 'REFRESH_TOKEN_EXPIRES_DAYS',
  'CLIENT_URL'
];

function validateEnv() {
  const missing = required.filter((key) => !process.env[key] || !process.env[key].trim());
  if (process.env.NODE_ENV === 'production') {
    for (const key of ['ADMIN_EMAIL', 'ADMIN_PASSWORD']) {
      if (!process.env[key] || !process.env[key].trim()) missing.push(key);
    }
  }
  if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (process.env.NODE_ENV === 'production') {
    const access = process.env.JWT_ACCESS_SECRET;
    const refresh = process.env.JWT_REFRESH_SECRET;
    if (access.length < 32 || refresh.length < 32) {
      console.error('Production JWT secrets must be at least 32 characters.');
      process.exit(1);
    }
    if (access === refresh) {
      console.error('Production JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ.');
      process.exit(1);
    }
  }
}

module.exports = { validateEnv };
