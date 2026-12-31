# Dekant Backend

Security-hardened Node.js, Express, and Mongoose API for an original perfume and decant shop.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill all values.
3. Start MongoDB Atlas and configure network access for the backend.
4. Run the seed script in development:
   ```bash
   npm run seed
   ```
5. Import the product photos (optional, see [Images](#images)):
   ```bash
   npm run slike -- --probno   # dry run, writes nothing
   npm run slike
   ```
6. Start the API:
   ```bash
   npm start
   ```

Development mode:
```bash
npm run dev
```

The API runs at `http://localhost:3000` by default.

## Tests and deployment

```bash
npm test
```

The tests start the real server in production mode with an empty in-memory MongoDB, so they need no `.env` and never touch the real database. The first run downloads MongoDB (large on Windows). To use an existing `mongod`, set `MONGOMS_SYSTEM_BINARY` to its path.

- `.github/workflows/ci.yml` runs the tests and `npm audit` on every push to `main` and on every pull request.
- Render deploys `main`. With **Settings > Auto-Deploy** set to **After CI Checks Pass**, a commit whose tests fail is not deployed.
- `.github/dependabot.yml` opens pull requests for outdated packages and actions every Monday.

## Rate limits

Per 15 minutes. The wider limit counts the address the request really came from, so a forged `X-Forwarded-For` does not help.

| Requests | Per visitor | Per sending address |
| --- | --- | --- |
| All `/api` routes | 600 | 6000 |
| Login, failed only | 10 | 100 |
| Registration | 10 | 100 |
| Session refresh | 60 | 1500 |
| Password change, failed only | 10 | 100 |
| Orders | 20 | 200 |
| Reviews | 20 | 200 |
| Images | 3000 | 30000 |

Over the limit the API responds with `429` and a `Retry-After` header. Counters are kept in memory and reset when the server restarts.

## Environment variables

- `NODE_ENV`: `development` or `production`
- `PORT`: HTTP port
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_ACCESS_SECRET`: HS256 access-token signing secret
- `JWT_REFRESH_SECRET`: refresh-token signing secret (not used for JWT signing)
- `ACCESS_TOKEN_EXPIRES`: access-token lifetime, for example `15m`
- `REFRESH_TOKEN_EXPIRES_DAYS`: refresh-token lifetime in days
- `CLIENT_URL`: comma-separated allowed frontend origins
- `TRUST_PROXY`: number of proxies in front of the API in production (default `1`), used to read the visitor IP
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: initial admin credentials

Generate strong secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## API routes

### Authentication

- `POST /api/auth/register`
  ```json
  {"name":"Ahmet","email":"ahmet@example.com","password":"StrongPass123","phone":"+381600000000"}
  ```
- `POST /api/auth/login`
  ```json
  {"email":"ahmet@example.com","password":"StrongPass123"}
  ```
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all`
- `GET /api/auth/me`
- `PUT /api/auth/me`
  ```json
  {"name":"Ahmet","phone":"+381600000000","address":{"street":"Main 1","city":"Belgrade","postalCode":"11000","country":"Serbia"}}
  ```
- `PUT /api/auth/change-password`
  ```json
  {"currentPassword":"StrongPass123","newPassword":"BetterPass456"}
  ```

### Products

- `GET /api/products?page=1&limit=12&search=oud&brand=Tom%20Ford&gender=unisex&concentration=EDP&type=dekant&minPrice=1000&maxPrice=10000&sort=rating&order=desc`
- `GET /api/products/brands`
- `GET /api/products/:idOrSlug`
- `POST /api/products` (the slug is generated from the name when omitted)
- `PUT /api/products/:id`
- `DELETE /api/products/:id` (also deletes the product's image)
- `POST /api/products/:id/image`
- `GET /api/admin/products` (includes hidden products)
- `POST /api/products/:id/variants`
- `PUT /api/products/:id/variants/:variantId`
- `DELETE /api/products/:id/variants/:variantId`

Admin product and variant request bodies accept fields whitelisted by the API. Variant example:
```json
{"label":"5 ml decant","type":"dekant","volumeMl":5,"price":4200,"stock":35,"isActive":true}
```

### Images

Photos are stored in MongoDB, in their own `images` collection. A product keeps only the image ID, and API responses return `imageUrl`, never the image content. Products with an older image URL keep working.

- `POST /api/products/:id/image`: admin only, `multipart/form-data`, field `image`, at most 2 MB. JPEG, PNG and WebP are accepted, and the type is read from the file content. The new image is saved before the old one is deleted.
- `GET /api/images/:id`: public. Every upload gets a new ID, so responses are cached for a year.

`npm run slike` imports `../dekantce-dizajn/img/*-foto.webp` and links each photo to its product. Products that already have an image are skipped, so it can be run again safely.

### Reviews

- `GET /api/products/:id/reviews`
- `POST /api/products/:id/reviews`
  ```json
  {"rating":5,"comment":"Excellent fragrance and fast delivery."}
  ```
- `DELETE /api/reviews/:id`

### Orders

- `POST /api/orders`
  ```json
  {
    "items":[{"product":"PRODUCT_ID","variantId":"VARIANT_ID","quantity":2}],
    "shippingAddress":{
      "fullName":"Ahmet Example","phone":"+381600000000","street":"Main 1",
      "city":"Belgrade","postalCode":"11000","country":"Serbia"
    },
    "paymentMethod":"pouzecem",
    "note":"Please deliver after 16:00"
  }
  ```
  Decant sets go in `sets`, next to or instead of `items`. Each set is a list of different decants, and the server applies the discount for its size:
  ```json
  {"sets":[[{"product":"ID","variantId":"ID"},{"product":"ID","variantId":"ID"},{"product":"ID","variantId":"ID"}]]}
  ```
- `GET /api/orders/my`
- `GET /api/orders/:id`
- `GET /api/orders?status=na%20cekanju`
- `PUT /api/orders/:id/status`
  ```json
  {"status":"potvrdjeno"}
  ```
- `PUT /api/orders/:id/payment` (admin)
  ```json
  {"isPaid":true}
  ```

All prices and order totals are calculated by the server from current product and variant records.

### Set discounts

- `GET /api/set-discounts`
- `PUT /api/admin/set-discounts` (admin)
  ```json
  {"tiers":[{"minItems":3,"percent":10},{"minItems":5,"percent":15}]}
  ```

### Wishlist

All wishlist routes require authentication.

- `GET /api/wishlist`
- `POST /api/wishlist/:productId`
- `DELETE /api/wishlist/:productId`

`POST` and `DELETE` use validated MongoDB ObjectIds. Wishlist entries are populated with active products only.

### Admin users

These routes require authentication and the `admin` role.

- `GET /api/users?page=1&limit=20&search=ahmet`
- `PUT /api/users/:id/role`
  ```json
  {"role":"admin"}
  ```
- `PUT /api/users/:id/active`
  ```json
  {"isActive":false}
  ```

User listings support pagination and name/email search and never expose password or refresh-token data. An admin cannot change their own role. Deactivating a user revokes all of that user's active refresh tokens.

### Admin statistics

- `GET /api/admin/stats`

This admin-only endpoint returns total orders, non-cancelled revenue, orders grouped by status, user and product counts, the five latest orders, and active products whose total variant stock is below 10.
