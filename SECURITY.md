# Security

## Implemented protections

- Helmet with CSP, HSTS, anti-sniffing, denied framing, and no-referrer policy
- Explicit CORS origin allowlist with credentials
- Production HTTPS enforcement
- Request size limits and parameter pollution protection
- Recursive rejection of MongoDB operator keys, dotted keys and prototype keys in body, query and params
- No SQL is used. Database injection means MongoDB operators, and `test/security.test.js` covers both kinds of input
- Identifiers, email addresses and the refresh cookie are accepted only as plain strings
- Mongoose strict schemas and sanitizeFilter
- bcrypt cost 12 and password policy enforcement
- HS256 access JWT verification and DB-backed current user role
- Opaque, hashed, rotating refresh tokens
- HttpOnly, Secure-in-production, Strict-SameSite refresh cookies
- Refresh-token reuse theft detection
- Account lockout after repeated login failures
- Role checks on every admin route
- Server-side ownership checks for orders and reviews
- Transactional, conditional stock updates to prevent overselling
- Server-calculated order prices
- ObjectId validation, regex escaping, pagination limits, and field whitelists
- Centralized sanitized errors and sensitive request logging avoidance
- Separate rate limits for login, registration, session refresh, password change, orders, reviews and images, per visitor and per sending address (forged `X-Forwarded-For` does not bypass them)
- Tests and `npm audit` on every push, weekly dependency updates through Dependabot
- Image uploads are admin only, limited to 2 MB, and checked by file content (JPEG, PNG, WebP); images are served with `nosniff` and a fixed Content-Type
- Wishlist mutations and admin user-management routes inherit the general API rate limit
- Wishlist and admin identifier parameters require validated MongoDB ObjectIds
- Admin role changes cannot change the acting administrator's own role
- Deactivating an account revokes every active refresh token for that user
- User listings exclude password fields and refresh-token records
- Product image values accept only HTTPS URLs or constrained `/perfumes/*.jpg`, `.jpeg`, `.png`, or `.webp` paths

## Pre-deployment checklist

- Deploy behind HTTPS and verify certificates and redirects.
- Generate unique access and refresh secrets of at least 32 characters.
- Rotate secrets and refresh-token storage if credentials are exposed.
- Restrict Atlas Network Access to the backend server IP only.
- Use an Atlas database user with read/write access only to `parfimerija`.
- Enable Atlas backups and verify restoration procedures.
- Set `NODE_ENV=production`, real Atlas credentials, and exact frontend origins.
- Never commit `.env`, secrets, logs, or backups.
- Run `npm run audit` and remediate vulnerabilities before release.
- Restrict MongoDB transactions to a supported Atlas cluster tier.
- Review provider logs and configure centralized monitoring and alerting.
