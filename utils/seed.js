require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { validateEnv } = require('../config/env');
const { validatePassword } = require('./password');
const User = require('../models/User');
const Product = require('../models/Product');
const SetDiscount = require('../models/SetDiscount');
const { perfumes, setDiscounts, toProduct } = require('./catalog');

validateEnv();

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to seed production. Use --force only when explicitly intended.');
  process.exit(1);
}

const passwordError = validatePassword(process.env.ADMIN_PASSWORD);
if (passwordError) {
  console.error(`Invalid ADMIN_PASSWORD: ${passwordError}`);
  process.exit(1);
}

async function seed() {
  await connectDB();
  await User.updateOne(
    { email: process.env.ADMIN_EMAIL.toLowerCase() },
    { $set: { name: 'Administrator', role: 'admin', isActive: true, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12) } },
    { upsert: true }
  );

  // Postojeći parfem se ne dira, da ponovno pokretanje ne poništi izmjene iz admina.
  // Obrnut redoslijed: najnoviji je prvi u listi, pa katalog počinje prvim parfemom.
  for (const perfume of [...perfumes].reverse()) {
    if (!await Product.exists({ slug: perfume.slug })) await Product.create(toProduct(perfume));
  }
  if (!await SetDiscount.exists({})) await SetDiscount.insertMany(setDiscounts);
  console.log('Seed completed');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seed failed:', error.name || 'UnknownError');
  process.exit(1);
});
