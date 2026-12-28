// Ubacuje fotografije <slug>-foto.webp iz dizajna u bazu i povezuje ih sa parfemima.
//   npm run slike              upisuje
//   npm run slike -- --probno  samo pokazuje šta bi uradio
// Parfem koji već ima sliku u bazi se preskače, pa ponovno pokretanje ne pravi duplikate.
require('dotenv').config();
const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const Image = require('../models/Image');
const detectImageType = require('./imageType');
const { perfumes } = require('./catalog');

const { MAX_IMAGE_BYTES } = Image;
const DIR = path.resolve(__dirname, '../../dekantce-dizajn/img');
const SUFFIX = '-foto.webp';
const dryRun = process.argv.includes('--probno');

const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

// Prvo slug, pa naziv: parfem dodat kroz admin ima slug napravljen iz naziva.
function findProduct(products, key) {
  const bySlug = products.find((product) => product.slug === key);
  if (bySlug) return bySlug;
  const known = perfumes.find((perfume) => perfume.slug === key);
  return known && products.find((product) => normalize(product.name) === normalize(known.name));
}

async function attach(product, image) {
  const session = await mongoose.startSession();
  try {
    // Slika i veza se upisuju zajedno, pa prekid ne ostavlja sliku bez parfema.
    return await session.withTransaction(async () => {
      const [saved] = await Image.create([image], { session });
      const result = await Product.updateOne({ _id: product._id, image: null }, { $set: { image: saved._id } }, { session });
      if (result.modifiedCount !== 1) throw new Error('parfem je u međuvremenu dobio sliku');
    });
  } finally {
    await session.endSession();
  }
}

async function run() {
  const files = (await fs.readdir(DIR)).filter((file) => file.endsWith(SUFFIX)).sort();
  await connectDB();
  if (!dryRun) await Image.createCollection();
  const products = await Product.find().select('name slug image');
  const count = { dodano: 0, preskočeno: 0, 'bez parfema': 0, greška: 0 };

  for (const file of files) {
    const product = findProduct(products, file.slice(0, -SUFFIX.length));
    if (!product) { count['bez parfema']++; console.log(`- ${file}: nema parfema`); continue; }
    if (product.image) { count.preskočeno++; console.log(`= ${product.name}: već ima sliku`); continue; }
    try {
      const data = await fs.readFile(path.join(DIR, file));
      const contentType = detectImageType(data);
      if (!contentType) throw new Error('nije JPEG, PNG ni WebP');
      if (data.length > MAX_IMAGE_BYTES) throw new Error('veća je od 2 MB');
      if (!dryRun) await attach(product, { data, contentType, size: data.length });
      count.dodano++;
      console.log(`+ ${product.name}: ${file}`);
    } catch (error) {
      count.greška++;
      console.error(`! ${product.name}: ${error.message}`);
    }
  }
  console.log(`${dryRun ? 'Probno, ništa nije upisano. ' : ''}${Object.entries(count).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
  await mongoose.disconnect();
  if (count.greška) process.exitCode = 1;
}

run().catch((error) => {
  console.error('Uvoz nije uspio:', error.message);
  process.exit(1);
});
