require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const hpp = require('hpp');
const morgan = require('morgan');
const compression = require('compression');
const mongoose = require('mongoose');

const { validateEnv } = require('./config/env');
validateEnv();

const connectDB = require('./config/db');
const sanitizeRequest = require('./middleware/sanitize');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { generalLimiter } = require('./middleware/rateLimiters');

const app = express();
app.disable('x-powered-by');
// Broj proxyja ispred servera. Ako je pogrešan, svi kupci dijele jednu IP adresu i jedan limit prijava.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"],
      formAction: ["'none'"], scriptSrc: ["'none'"], connectSrc: ["'self'"]
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  noSniff: true,
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'no-referrer' }
}));

// Prije opšteg CORS-a i limita: slike su javne i imaju svoja pravila.
app.use('/api/images', require('./routes/imageRoutes'));

const allowedOrigins = process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header are accepted for server-to-server clients.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Origin is not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600
}));

app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    const secure = req.secured || req.get('x-forwarded-proto') === 'https';
    if (!secure) return res.status(400).json({ success: false, message: 'HTTPS required' });
  }
  next();
});

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(hpp({ whitelist: ['brand', 'gender', 'concentration', 'type'] }));
app.use(sanitizeRequest);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  skip: (req) => req.path.startsWith('/api/auth') // Avoid log noise for sensitive auth paths.
}));

app.use('/api', generalLimiter);
// Zahtjevi idu preko domene frontenda, a njegov CDN ne smije čuvati odgovore sa podacima kupaca.
// Izuzetak su liste koje su iste za sve (middleware/publicCache).
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'private, no-cache'); next(); });
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api', require('./routes/reviewRoutes'));
app.use('/api/set-discounts', require('./routes/setDiscountRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.get('/', (req, res) => {
  res.json({ success: true, message: 'API radi' });
});

app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  app.listen(process.env.PORT || 3000, () => {
    console.log(`Server listening on port ${process.env.PORT || 3000}`);
  });
}

start();

async function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  await mongoose.disconnect();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason?.name || 'UnknownError');
  process.exit(1);
});
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error?.name || 'UnknownError');
  process.exit(1);
});
