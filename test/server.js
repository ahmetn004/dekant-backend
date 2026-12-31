// Pokreće pravi server u produkcijskom režimu, sa praznom MongoDB bazom u memoriji. Prava baza se ne dira.
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');

const ADMIN = { email: 'admin@test.example', password: 'AdminTest12345' };
const BUYER = { name: 'Kupac Test', email: 'kupac@test.example', password: 'KupacTest12345' };
const ADDRESS = { fullName: 'Kupac Test', phone: '060123456', street: 'Ulica 1', city: 'Sjenica', postalCode: '36310', country: 'Srbija' };

const freePort = () => new Promise((resolve, reject) => {
  const probe = net.createServer().once('error', reject).listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});

let nextIp = 1;
const newIp = () => { nextIp += 1; return `10.${nextIp >> 16 & 255}.${nextIp >> 8 & 255}.${nextIp & 255}`; };

async function startServer() {
  // transakcije pri naručivanju traže replica set
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  const port = await freePort();
  await seed(db.getUri());

  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NODE_ENV: 'production', PORT: String(port), MONGODB_URI: db.getUri(), TRUST_PROXY: '2',
      JWT_ACCESS_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40),
      ACCESS_TOKEN_EXPIRES: '15m', REFRESH_TOKEN_EXPIRES_DAYS: '7', CLIENT_URL: 'https://shop.example',
      ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password
    }
  });
  let log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { log += chunk; });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server did not start:\n${log}`)), 30000);
    child.once('exit', () => { clearTimeout(timer); reject(new Error(`Server stopped:\n${log}`)); });
    child.stdout.on('data', () => { if (log.includes('listening')) { clearTimeout(timer); resolve(); } });
  });

  /** Svaki zahtjev podrazumijevano dolazi sa nove adrese, da limiti ne utiču na druge testove. */
  async function api(method, url, { token, body, raw, cookie, visitor = newIp(), peer = newIp(), headers } = {}) {
    const response = await fetch(`http://127.0.0.1:${port}${url}`, {
      method,
      headers: {
        'x-forwarded-proto': 'https', 'x-forwarded-for': `${visitor}, ${peer}`,
        ...(token && { authorization: `Bearer ${token}` }),
        ...(cookie && { cookie }),
        ...((body !== undefined || raw !== undefined) && { 'content-type': 'application/json' }),
        ...headers
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body))
    });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* odgovor nije JSON */ }
    return { status: response.status, json, headers: response.headers, cookie: response.headers.getSetCookie()[0]?.split(';')[0] };
  }

  const login = async (user) => (await api('POST', '/api/auth/login', { body: { email: user.email, password: user.password } })).json.data.accessToken;

  async function stop() {
    child.removeAllListeners('exit');
    const closed = new Promise((resolve) => child.once('exit', resolve));
    child.kill();
    await closed;
    await db.stop();
  }
  return { api, login, stop, log: () => log };
}

async function seed(uri) {
  const User = require('../models/User');
  const Product = require('../models/Product');
  const SetDiscount = require('../models/SetDiscount');
  await mongoose.connect(uri, { dbName: 'parfimerija', autoIndex: false });
  // u produkciji server ne pravi indekse, pa se ovdje prave kao na pravoj bazi
  for (const name of ['User', 'Product', 'SetDiscount', 'Review', 'Order', 'RefreshToken', 'Image']) await require(`../models/${name}`).createIndexes();
  await User.create({ ...ADMIN, name: 'Admin Test', role: 'admin' });
  await User.create(BUYER);
  const variants = [[5, 1000], [10, 1800]].map(([volumeMl, price]) => ({ label: `Dekant ${volumeMl}ml`, type: 'dekant', volumeMl, price, stock: 5 }));
  await Product.create(['Naxos', 'Asad', 'Khamrah'].map((name) => ({ name, brand: 'Test', slug: name.toLowerCase(), gender: 'unisex', concentration: 'EDP', variants })));
  await SetDiscount.create({ minItems: 3, percent: 10 });
  await mongoose.disconnect();
}

module.exports = { startServer, newIp, ADMIN, BUYER, ADDRESS };
