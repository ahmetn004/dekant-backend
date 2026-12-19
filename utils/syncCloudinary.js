require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');

const {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} = process.env;

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Nedostaju CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY ili CLOUDINARY_API_SECRET u .env fajlu.');
  process.exit(1);
}

// Skida folder, ekstenziju i Cloudinary nastavak (_ab12cd), pa normalizuje
function clean(value) {
  return String(value || '')
    .split('/')
    .pop()
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .replace(/_[a-z0-9]{6}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function fetchAllCloudinaryResources() {
  const auth = Buffer.from(`${CLOUDINARY_API_KEY}:${CLOUDINARY_API_SECRET}`).toString('base64');
  let resources = [];
  let nextCursor = null;

  do {
    const url = new URL(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/resources/image`);
    url.searchParams.set('type', 'upload');
    url.searchParams.set('max_results', '500');
    if (nextCursor) url.searchParams.set('next_cursor', nextCursor);

    const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
    if (!res.ok) {
      throw new Error(`Cloudinary API greška (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    resources = resources.concat(data.resources || []);
    nextCursor = data.next_cursor || null;
  } while (nextCursor);

  return resources;
}

async function sync() {
  await connectDB();

  console.log('Preuzimanje liste slika sa Cloudinary-ja...');
  const resources = await fetchAllCloudinaryResources();
  console.log(`Pronađeno ukupno ${resources.length} slika na Cloudinary-ju:`);
  resources.forEach((r) =>
    console.log(`  public_id: ${r.public_id} | display_name: ${r.display_name || '-'}`)
  );
  console.log('');

  const products = await Product.find({});
  const used = new Set();
  const unmatched = [];
  let updatedCount = 0;

  for (const product of products) {
    const slug = clean(product.slug);

    const match = resources.find(
      (r) => clean(r.public_id) === slug || clean(r.display_name) === slug
    );

    if (match && match.secure_url) {
      await Product.updateOne({ _id: product._id }, { $set: { images: [match.secure_url] } });
      used.add(match.public_id);
      updatedCount++;
      console.log(`✅ ${product.brand} - ${product.name} -> ${match.secure_url}`);
    } else {
      unmatched.push(`${product.brand} - ${product.name} (slug: ${product.slug})`);
    }
  }

  console.log(`\nGotovo! Ažurirano ${updatedCount} od ${products.length} parfema.`);

  if (unmatched.length) {
    console.log('\n⚠️ Bez slike na Cloudinary-ju:');
    unmatched.forEach((u) => console.log(`  - ${u}`));
  }

  const unused = resources.filter((r) => !used.has(r.public_id));
  if (unused.length) {
    console.log('\nℹ️ Slike na Cloudinary-ju koje nisu povezane ni sa jednim parfemom:');
    unused.forEach((r) => console.log(`  - ${r.public_id}`));
  }

  await mongoose.disconnect();
}

sync().catch((err) => {
  console.error('Greška pri sinhronizaciji:', err.message);
  process.exit(1);
});