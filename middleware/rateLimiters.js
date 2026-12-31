const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;

// req.ip je adresa posjetioca iz X-Forwarded-For. Ko zove API mimo sajta može je izmisliti, pa se uz nju
// broji i adresa jedan korak bliže serveru. Nju upisuje proxy: to je server sajta ili onaj ko zove direktno.
const peerKey = (req) => ipKeyGenerator(req.ips[1] || req.ip);

/**
 * Dva limita po 15 minuta: jedan po posjetiocu i jedan širi po adresi sa koje je zahtjev stvarno stigao.
 * Širi mora biti mnogo veći, jer preko servera sajta prolaze svi kupci.
 */
function limiter(perVisitor, perPeer, options = {}) {
  const base = {
    windowMs: 15 * MINUTE,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
    ...options
  };
  return [
    rateLimit({ ...base, limit: perPeer, keyGenerator: peerKey, standardHeaders: false }),
    rateLimit({ ...base, limit: perVisitor })
  ];
}

// Uspješna prijava se ne broji, da kupci iza iste IP adrese ne zaključaju jedni druge.
const onlyFailed = { skipSuccessfulRequests: true };

module.exports = {
  generalLimiter: limiter(600, 6000),
  loginLimiter: limiter(10, 100, onlyFailed),
  registerLimiter: limiter(10, 100),
  // Sajt sam obnavlja prijavu, pa ovaj limit ne smije smetati običnom korišćenju.
  refreshLimiter: limiter(60, 1500),
  passwordLimiter: limiter(10, 100, onlyFailed),
  orderLimiter: limiter(20, 200),
  reviewLimiter: limiter(20, 200),
  // Jedna strana učita desetine slika, pa slike ne troše opšti limit.
  imageLimiter: limiter(3000, 30000)
};
