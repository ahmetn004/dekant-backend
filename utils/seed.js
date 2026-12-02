require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { validateEnv } = require('../config/env');
const { validatePassword } = require('./password');
const User = require('../models/User');
const Product = require('../models/Product');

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

const perfumes = [
  ['Aventus', 'Creed', 'muski', 'EDP', 'Bergamot, Pineapple, Birch'],
  ['Sauvage', 'Dior', 'muski', 'EDT', 'Calabrian Bergamot, Pepper, Ambroxan'],
  ['Black Opium', 'Yves Saint Laurent', 'zenski', 'EDP', 'Pear, Coffee, Vanilla'],
  ['Coco Mademoiselle', 'Chanel', 'zenski', 'EDP', 'Orange, Jasmine, Patchouli'],
  ['Oud Wood', 'Tom Ford', 'unisex', 'EDP', 'Rosewood, Cardamom, Oud'],
  ['Acqua di Gio', 'Giorgio Armani', 'muski', 'EDT', 'Sea Notes, Citrus, Cedar'],
  ['Good Girl', 'Carolina Herrera', 'zenski', 'EDP', 'Almond, Jasmine, Tonka'],
  ['Wood Sage & Sea Salt', 'Jo Malone', 'unisex', 'EDC', 'Ambrette, Sea Salt, Sage'],
  ['Alien', 'Mugler', 'zenski', 'EDP', 'Jasmine, Amber, Woods'],
  ['Le Male', 'Jean Paul Gaultier', 'muski', 'EDT', 'Mint, Vanilla, Lavender']
];

async function seed() {
  await connectDB();
  await User.updateOne(
    { email: process.env.ADMIN_EMAIL.toLowerCase() },
    { $set: { name: 'Administrator', role: 'admin', isActive: true, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12) } },
    { upsert: true }
  );

  for (const [name, brand, gender, concentration, notesText] of perfumes) {
    const notes = notesText.split(', ');
    const slug = `${brand}-${name}`.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await Product.updateOne(
      { slug },
      {
        $set: {
          name, brand, slug, gender, concentration,
          description: `${name} by ${brand}, a carefully curated original fragrance for discerning customers.`,
          images: [],
          notes: { top: [notes[0]], heart: [notes[1]], base: [notes[2]] },
          isFeatured: perfumes.indexOf(perfumes.find((p) => p[0] === name)) < 3,
          isActive: true,
          variants: [
            { label: '2 ml decant', type: 'dekant', volumeMl: 2, price: 1800, stock: 50, isActive: true },
            { label: '5 ml decant', type: 'dekant', volumeMl: 5, price: 4200, stock: 35, isActive: true },
            { label: '10 ml decant', type: 'dekant', volumeMl: 10, price: 7800, stock: 20, isActive: true },
            { label: 'Original bottle', type: 'original', volumeMl: 100, price: 24000, stock: 8, isActive: true }
          ]
        }
      },
      { upsert: true }
    );
  }
  console.log('Seed completed');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seed failed:', error.name || 'UnknownError');
  process.exit(1);
});
