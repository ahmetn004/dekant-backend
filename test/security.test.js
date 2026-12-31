const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, newIp, ADMIN, BUYER, ADDRESS } = require('./server');

let api, stop, log, admin, buyer, products;
before(async () => {
  const server = await startServer();
  ({ api, stop, log } = server);
  [admin, buyer] = await Promise.all([server.login(ADMIN), server.login(BUYER)]);
  products = (await api('GET', '/api/products?limit=50')).json.data;
}, { timeout: 900000 });
after(() => stop?.());

const login = (body, options) => api('POST', '/api/auth/login', { body, ...options });

test('prijava se ne može zaobići operatorima', async () => {
  const attacks = [
    { email: { $ne: null }, password: { $ne: null } },
    { email: { $gt: '' }, password: 'x' },
    { email: ADMIN.email, password: { $ne: '' } },
    { email: ADMIN.email, password: { $regex: '.*' } },
    { email: { $regex: '^admin' }, password: ADMIN.password },
    { email: [ADMIN.email], password: ADMIN.password },
    { email: ADMIN.email, password: [ADMIN.password] },
    { $where: 'sleep(1000)', email: ADMIN.email, password: 'x' },
    { $or: [{}, { email: ADMIN.email }], password: 'x' }
  ];
  for (const attack of attacks) {
    const { status, json } = await login(attack);
    assert.equal(status, 400, JSON.stringify(attack));
    assert.equal(json.success, false);
  }
});

test('SQL naredbe su običan tekst i ništa ne otvaraju', async () => {
  for (const text of ["' OR '1'='1", "admin@test.example' --", "'; DROP TABLE users; --", '" OR ""="', "' UNION SELECT * FROM users --"]) {
    assert.notEqual((await login({ email: text, password: text })).status, 200, text);
    assert.equal((await login({ email: ADMIN.email, password: text })).status, 401, text);
    assert.ok((await api('GET', `/api/products?search=${encodeURIComponent(text)}`)).status < 500, text);
    assert.equal((await api('GET', `/api/products/${encodeURIComponent(text)}`)).status, 404, text);
  }
  assert.equal((await api('GET', '/api/products?limit=50')).json.data.length, products.length);
});

test('operatori u adresi ne prolaze', async () => {
  for (const query of ['brand[$ne]=x', 'search[$regex]=.*', '$where=1', 'status[$gt]=', 'brand.x=1']) {
    assert.equal((await api('GET', `/api/products?${query}`)).status, 400, query);
  }
  assert.equal((await api('GET', '/api/orders?status[$ne]=x', { token: admin })).status, 400);
  assert.equal((await api('GET', '/api/users?search[$ne]=x', { token: admin })).status, 400);
  // regularni izraz iz pretrage je običan tekst
  assert.equal((await api('GET', '/api/users?search=.*', { token: admin })).json.data.length, 0);
});

test('operatori u izmjenama ne prolaze', async () => {
  const id = products[0]._id;
  const attacks = [
    ['PUT', '/api/auth/me', buyer, { address: { $set: { role: 'admin' } } }],
    ['PUT', '/api/auth/me', buyer, { name: { $gt: '' } }],
    ['PUT', '/api/auth/me', buyer, { address: { 'x.role': 'admin' } }],
    ['POST', `/api/products/${id}/reviews`, buyer, { rating: { $gt: 0 }, comment: 'x' }],
    ['PUT', `/api/products/${id}`, admin, { $set: { price: 1 } }],
    ['PUT', '/api/admin/set-discounts', admin, { tiers: [{ minItems: { $gt: 1 }, percent: 10 }] }]
  ];
  for (const [method, url, token, body] of attacks) {
    assert.equal((await api(method, url, { token, body })).status, 400, JSON.stringify(body));
  }
  assert.equal((await api('PUT', '/api/auth/me', { token: buyer, raw: '{"__proto__":{"role":"admin"}}' })).status, 400);
  // polje koje kupac ne smije mijenjati se zanemaruje
  await api('PUT', '/api/auth/me', { token: buyer, body: { role: 'admin', name: BUYER.name } });
  assert.equal((await api('GET', '/api/auth/me', { token: buyer })).json.data.role, 'user');
});

test('kolačić za obnavljanje prima samo tekst', async () => {
  for (const value of ['j:{"$ne":null}', 'j:["a"]', 'j:{"tokenHash":{"$ne":null}}']) {
    const cookie = `refreshToken=${encodeURIComponent(value)}`;
    assert.equal((await api('POST', '/api/auth/refresh', { cookie })).status, 401, value);
    assert.equal((await api('POST', '/api/auth/logout', { cookie })).status, 200, value);
  }
});

test('nijedan pogrešan oblik podataka ne ruši server', async () => {
  const id = products[0]._id, variant = products[0].variants[0]._id;
  const odd = [null, 1, true, 'x', '', [], [null], [[]], {}, [id], { a: 1 }, 'x'.repeat(300)];
  const good = { items: [{ product: id, variantId: variant, quantity: 1 }], sets: [], shippingAddress: ADDRESS, paymentMethod: 'pouzecem', note: '' };
  const routes = [
    ['POST', '/api/auth/register', null, { name: 'Ime Prezime', email: 'x@test.example', password: 'Lozinka12345', phone: '', address: {} }],
    ['POST', '/api/auth/login', null, { email: 'x@test.example', password: 'x' }],
    ['PUT', '/api/auth/me', buyer, { name: BUYER.name, phone: '', address: {} }],
    ['PUT', '/api/auth/change-password', buyer, { currentPassword: 'x', newPassword: 'Lozinka12345' }],
    ['POST', '/api/orders', buyer, good],
    ['POST', `/api/products/${id}/reviews`, buyer, { rating: 5, comment: 'x' }],
    ['PUT', `/api/products/${'a'.repeat(24)}`, admin, { name: 'x', notes: {}, variants: [], images: [] }],
    ['POST', '/api/products', admin, { name: '', brand: 'x', slug: 'x', gender: 'unisex', concentration: 'EDP', notes: {}, variants: [], images: [] }],
    ['PUT', `/api/products/${id}/variants/${variant}`, admin, { price: 1000, stock: 5, label: 'x' }],
    ['PUT', '/api/admin/set-discounts', admin, { tiers: 'x' }],
    ['PUT', `/api/users/${'a'.repeat(24)}/role`, admin, { role: 'user' }],
    ['PUT', `/api/orders/${'a'.repeat(24)}/status`, admin, { status: 'poslato' }]
  ];
  const failed = [];
  for (const [method, url, token, valid] of routes) {
    const bodies = [undefined, ...odd];
    for (const key of Object.keys(valid)) for (const value of odd) bodies.push({ ...valid, [key]: value });
    if (valid.items) {
      for (const value of odd) {
        for (const key of ['product', 'variantId', 'quantity']) bodies.push({ ...valid, items: [{ ...valid.items[0], [key]: value }] });
        bodies.push({ ...valid, items: [value] }, { ...valid, sets: [value] }, { ...valid, sets: [[value, value, value]] });
      }
    }
    await Promise.all(bodies.map(async (body) => {
      const { status } = await api(method, url, { token, body });
      if (status >= 500) failed.push(`${method} ${url} ${JSON.stringify(body)?.slice(0, 120)}`);
    }));
  }
  for (const raw of ['{', '{"a":', '"']) {
    if ((await api('POST', '/api/auth/login', { raw })).status !== 400) failed.push(`raw ${raw}`);
  }
  if ((await api('POST', '/api/auth/login', { raw: `{"email":"${'x'.repeat(11000)}"}` })).status !== 413) failed.push('10kb');
  if ((await api('GET', '/api/products/%')).status !== 400) failed.push('%');
  assert.deepEqual(failed, [], log());
});

test('limit prijava: po posjetiocu, a uspješna se ne broji', async () => {
  const visitor = newIp();
  for (let i = 0; i < 12; i++) assert.equal((await login(BUYER, { visitor })).status, 200);
  for (let i = 0; i < 10; i++) assert.equal((await login({ email: `nema${i}@test.example`, password: 'x' }, { visitor })).status, 401);
  const blocked = await login({ email: 'nema@test.example', password: 'x' }, { visitor });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.json.success, false);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  assert.equal((await login(BUYER)).status, 200, 'drugi posjetilac i dalje može da se prijavi');
});

test('izmišljena adresa posjetioca ne zaobilazi limit', async () => {
  const peer = newIp();
  const statuses = [];
  for (let i = 0; i < 11; i++) statuses.push(...await Promise.all(Array.from({ length: 10 }, () => api('POST', '/api/auth/login', { body: { email: 'x' }, peer }).then((r) => r.status))));
  assert.equal(statuses.filter((s) => s === 400).length, 100);
  assert.equal(statuses.filter((s) => s === 429).length, 10);
});

test('nalog se zaključava poslije pet pogrešnih lozinki', async () => {
  const user = { name: 'Za Zakljucavanje', email: 'brava@test.example', password: 'Zakljucan123' };
  await api('POST', '/api/auth/register', { body: user });
  for (let i = 0; i < 5; i++) assert.equal((await login({ ...user, password: 'Pogresna123' })).status, 401);
  assert.equal((await login(user)).status, 401);
});

test('ostali limiti', async () => {
  const limited = async (method, url, times, options) => {
    const visitor = newIp();
    const results = await Promise.all(Array.from({ length: times + 1 }, () => api(method, url, { visitor, ...options })));
    return results.filter((r) => r.status === 429).length;
  };
  assert.equal(await limited('POST', '/api/auth/register', 10, { body: {} }), 1);
  assert.equal(await limited('POST', '/api/auth/refresh', 60), 1);
  assert.equal(await limited('PUT', '/api/auth/change-password', 10, { token: buyer, body: {} }), 1);
  assert.equal(await limited('POST', '/api/orders', 20, { token: buyer, body: {} }), 1);
  assert.equal(await limited('POST', `/api/products/${products[0]._id}/reviews`, 20, { token: buyer, body: {} }), 1);
});

test('zaglavlja i HTTPS', async () => {
  const { headers } = await api('GET', '/api/products');
  assert.equal(headers.get('x-powered-by'), null);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.match(headers.get('strict-transport-security'), /max-age=31536000/);
  assert.equal((await api('GET', '/api/products', { headers: { 'x-forwarded-proto': 'http' } })).status, 400);
});
