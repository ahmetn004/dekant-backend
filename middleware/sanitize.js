// Operatori ($ne, a u adresi brand[$ne]), putanje sa tačkom i ključevi koji mijenjaju prototip objekta
const isDangerousKey = (key) => /(^|\[)\$/.test(key) || key.includes('.') || ['__proto__', 'constructor', 'prototype'].includes(key);

function containsDangerousKey(value) {
  if (!value || typeof value !== 'object') return false;
  for (const key of Object.keys(value)) {
    if (isDangerousKey(key)) return true;
    if (containsDangerousKey(value[key])) return true;
  }
  return false;
}

function stripHtml(value) {
  if (typeof value === 'string') return value.trim().replace(/<[^>]*>/g, '');
  if (Array.isArray(value)) return value.map(stripHtml);
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) value[key] = stripHtml(value[key]);
  }
  return value;
}

function sanitizeRequest(req, res, next) {
  req.body ??= {};
  if (containsDangerousKey(req.body) || containsDangerousKey(req.query) || containsDangerousKey(req.params)) {
    return res.status(400).json({ success: false, message: 'Invalid keys in request' });
  }
  stripHtml(req.body);
  stripHtml(req.query);
  stripHtml(req.params);
  next();
}

module.exports = sanitizeRequest;
