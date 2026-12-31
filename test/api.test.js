const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, ADMIN, BUYER, ADDRESS } = require('./server');

let api, stop, admin, buyer, products;
before(async () => {
  const server = await startServer();
  ({ api, stop } = server);
  [admin, buyer] = await Promise.all([server.login(ADMIN), server.login(BUYER)]);
  products = (await api('GET', '/api/products?limit=50')).json.data;
}, { timeout: 900000 });
after(() => stop?.());

const line = (slug, volumeMl = 5) => {
  const product = products.find((p) => p.slug === slug);
  return { product: product._id, variantId: product.variants.find((v) => v.volumeMl === volumeMl)._id };
};
const order = (body, token = buyer) => api('POST', '/api/orders', { token, body: { items: [], shippingAddress: ADDRESS, paymentMethod: 'pouzecem', ...body } });
const stock = async (slug, volumeMl = 5) => (await api('GET', `/api/products/${slug}`)).json.data.variants.find((v) => v.volumeMl === volumeMl).stock;

test('katalog je javan', async () => {
  assert.equal(products.length, 3);
  assert.equal((await api('GET', '/api/products?search=naxos')).json.data.length, 1);
  assert.equal((await api('GET', '/api/set-discounts')).json.data[0].percent, 10);
});

test('CDN čuva samo liste koje su iste za sve goste', async () => {
  const cache = async (url, token) => (await api('GET', url, { token })).headers.get('cache-control');
  for (const url of ['/api/products?limit=50', '/api/set-discounts']) {
    assert.match(await cache(url), /s-maxage=30/);
    assert.equal(await cache(url, admin), 'private, no-cache');
  }
  assert.equal(await cache('/api/products?limit=999'), 'private, no-cache'); // neispravan upit
  for (const url of ['/api/auth/me', '/api/orders/my', '/api/admin/products', '/api/wishlist']) assert.equal(await cache(url, admin), 'private, no-cache');
});

test('registracija, prijava, obnavljanje i odjava', async () => {
  const user = { name: 'Novi Kupac', email: 'novi@test.example', password: 'NoviKupac123' };
  assert.equal((await api('POST', '/api/auth/register', { body: user })).status, 201);
  assert.equal((await api('POST', '/api/auth/login', { body: { ...user, password: 'Pogresna123' } })).status, 401);
  const login = await api('POST', '/api/auth/login', { body: user });
  assert.equal(login.status, 200);
  assert.equal((await api('GET', '/api/auth/me', { token: login.json.data.accessToken })).json.data.email, user.email);
  const refreshed = await api('POST', '/api/auth/refresh', { cookie: login.cookie });
  assert.equal(refreshed.status, 200);
  assert.equal((await api('POST', '/api/auth/logout', { cookie: refreshed.cookie })).status, 200);
  assert.equal((await api('POST', '/api/auth/refresh', { cookie: refreshed.cookie })).status, 401);
});

test('cijenu i zalihu računa server, a otkazivanje vraća zalihu', async () => {
  const before = await stock('naxos');
  const created = await order({
    items: [{ ...line('naxos'), quantity: 2, price: 1, percent: 99 }],
    sets: [[line('naxos', 10), line('asad'), line('khamrah')]]
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.itemsPrice, 2000 + 1620 + 900 + 900);
  assert.equal(created.json.data.shippingPrice, 500);
  assert.equal(await stock('naxos'), before - 2);
  const id = created.json.data._id;
  assert.equal((await api('PUT', `/api/orders/${id}/status`, { token: buyer, body: { status: 'otkazano' } })).status, 403);
  assert.equal((await api('PUT', `/api/orders/${id}/status`, { token: admin, body: { status: 'otkazano' } })).status, 200);
  assert.equal(await stock('naxos'), before);
});

test('neispravne narudžbe se odbijaju', async () => {
  const items = [{ ...line('asad'), quantity: 1 }];
  assert.equal((await order({ items, paymentMethod: 'kartica' })).status, 400);
  assert.equal((await order({})).status, 400);
  assert.equal((await order({ items: [{ ...line('asad'), quantity: 9 }] })).status, 409);
  assert.equal((await order({ items }, admin)).status, 403);
  assert.equal((await order({ items }, 'lazni.token.ovdje')).status, 401);
});

test('admin rute su zatvorene za ostale', async () => {
  for (const url of ['/api/admin/stats', '/api/admin/products', '/api/orders', '/api/users']) {
    assert.equal((await api('GET', url)).status, 401, url);
    assert.equal((await api('GET', url, { token: buyer })).status, 403, url);
    assert.equal((await api('GET', url, { token: admin })).status, 200, url);
  }
});

test('tuđa narudžba se ne vidi', async () => {
  const mine = (await order({ items: [{ ...line('asad'), quantity: 1 }] })).json.data._id;
  const other = { name: 'Drugi Kupac', email: 'drugi@test.example', password: 'DrugiKupac123' };
  await api('POST', '/api/auth/register', { body: other });
  const token = (await api('POST', '/api/auth/login', { body: other })).json.data.accessToken;
  assert.equal((await api('GET', `/api/orders/${mine}`, { token })).status, 404);
  assert.equal((await api('GET', `/api/orders/${mine}`, { token: buyer })).status, 200);
});

test('omiljeni, recenzije i podaci naloga', async () => {
  const { product } = line('khamrah');
  assert.equal((await api('POST', `/api/wishlist/${product}`, { token: buyer })).json.data.length, 1);
  assert.equal((await api('DELETE', `/api/wishlist/${product}`, { token: buyer })).json.data.length, 0);
  const review = await api('POST', `/api/products/${product}/reviews`, { token: buyer, body: { rating: 5, comment: 'Odličan' } });
  assert.equal(review.status, 201);
  assert.equal((await api('DELETE', `/api/reviews/${review.json.data._id}`, { token: admin })).status, 200);
  assert.equal((await api('PUT', '/api/auth/me', { token: buyer, body: { phone: '060999888' } })).json.data.phone, '060999888');
});
