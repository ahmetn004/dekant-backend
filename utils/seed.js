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
  { slug: 'dior-sauvage-edp', name: 'Sauvage EDP', brand: 'Dior', gender: 'muski', concentration: 'EDP', featured: true, originalVolumeMl: 100, decantPrices: [2200, 4800, 8500], originalPrice: 14500,
    notes: { top: ['Calabrian bergamot', 'Mandarin'], heart: ['Nutmeg', 'Cinnamon'], base: ['Olibanum', 'Vanilla', 'Amber'] } },
  { slug: 'bleu-de-chanel-edp', name: 'Bleu de Chanel EDP', brand: 'Chanel', gender: 'muski', concentration: 'EDP', featured: true, originalVolumeMl: 100, decantPrices: [2400, 5200, 9200], originalPrice: 15500,
    notes: { top: ['Citrus accord', 'Artemisia'], heart: ['Lavender', 'Geranium'], base: ['Sandalwood', 'Cedar', 'Amber'] } },
  { slug: 'creed-aventus', name: 'Aventus', brand: 'Creed', gender: 'muski', concentration: 'EDP', featured: true, originalVolumeMl: 100, decantPrices: [4500, 9800, 18000], originalPrice: 52000,
    notes: { top: ['Bergamot', 'Blackcurrant', 'Pineapple'], heart: ['Birch', 'Patchouli', 'Jasmine'], base: ['Musk', 'Oakmoss', 'Ambergris', 'Vanilla'] } },
  { slug: 'ysl-libre-edp', name: 'Libre EDP', brand: 'Yves Saint Laurent', gender: 'zenski', concentration: 'EDP', featured: true, originalVolumeMl: 90, decantPrices: [2200, 4800, 8600], originalPrice: 14800,
    notes: { top: ['Lavender', 'Mandarin', 'Blackcurrant'], heart: ['Orange blossom', 'Jasmine'], base: ['Vanilla', 'Tonka bean', 'Amber'] } },
  { slug: 'mfk-baccarat-rouge-540', name: 'Baccarat Rouge 540', brand: 'Maison Francis Kurkdjian', gender: 'unisex', concentration: 'EDP', featured: true, originalVolumeMl: 70, decantPrices: [4200, 9500, 17500], originalPrice: 42000,
    notes: { top: ['Saffron', 'Jasmine'], heart: ['Amberwood', 'Ambergris'], base: ['Fir resin', 'Cedar'] } },
  { slug: 'pdm-layton', name: 'Layton', brand: 'Parfums de Marly', gender: 'unisex', concentration: 'EDP', featured: false, originalVolumeMl: 75, decantPrices: [3000, 6800, 12500], originalPrice: 29000,
    notes: { top: ['Apple', 'Lavender', 'Bergamot'], heart: ['Geranium', 'Violet', 'Jasmine'], base: ['Vanilla', 'Cardamom', 'Pepper', 'Sandalwood'] } },
  { slug: 'tom-ford-oud-wood', name: 'Oud Wood', brand: 'Tom Ford', gender: 'unisex', concentration: 'EDP', featured: false, originalVolumeMl: 50, decantPrices: [3200, 7200, 13200], originalPrice: 25000,
    notes: { top: ['Rosewood', 'Cardamom'], heart: ['Oud', 'Sandalwood', 'Vetiver'], base: ['Tonka bean', 'Amber', 'Vanilla'] } },
  { slug: 'lattafa-khamrah', name: 'Khamrah', brand: 'Lattafa', gender: 'unisex', concentration: 'EDP', featured: false, originalVolumeMl: 100, decantPrices: [1400, 3000, 5200], originalPrice: 6900,
    notes: { top: ['Cinnamon', 'Nutmeg', 'Bergamot'], heart: ['Praline', 'Dates', 'Tuberose', 'Mahonial'], base: ['Tonka bean', 'Myrrh', 'Amberwood', 'Vanilla', 'Akigalawood', 'Benzoin'] } },
  { slug: 'lattafa-asad', name: 'Asad', brand: 'Lattafa', gender: 'muski', concentration: 'EDP', featured: false, originalVolumeMl: 100, decantPrices: [1300, 2800, 4800], originalPrice: 6200,
    notes: { top: ['Black pepper', 'Tobacco', 'Pineapple'], heart: ['Coffee', 'Patchouli', 'Iris'], base: ['Vanilla', 'Amber', 'Dry woods', 'Benzoin', 'Labdanum'] } },
  { slug: 'afnan-9pm', name: '9PM', brand: 'Afnan', gender: 'muski', concentration: 'EDP', featured: false, originalVolumeMl: 100, decantPrices: [1200, 2600, 4500], originalPrice: 5800,
    notes: { top: ['Apple', 'Cinnamon', 'Wild lavender', 'Bergamot'], heart: ['Orange blossom', 'Lily of the valley'], base: ['Vanilla', 'Tonka bean', 'Amber', 'Patchouli'] } },
  { slug: 'armaf-club-de-nuit-intense-man', name: 'Club de Nuit Intense Man', brand: 'Armaf', gender: 'muski', concentration: 'EDP', featured: false, originalVolumeMl: 100, decantPrices: [1300, 2800, 4800], originalPrice: 6000,
    notes: { top: ['Lemon', 'Pineapple', 'Blackcurrant', 'Bergamot', 'Apple'], heart: ['Birch', 'Jasmine', 'Rose'], base: ['Musk', 'Ambergris', 'Patchouli', 'Vanilla'] } },
  { slug: 'jpg-le-male-elixir', name: 'Le Male Elixir', brand: 'Jean Paul Gaultier', gender: 'muski', concentration: 'Parfem', featured: false, originalVolumeMl: 75, decantPrices: [2000, 4400, 7800], originalPrice: 13500,
    notes: { top: ['Lavender', 'Mint'], heart: ['Vanilla', 'Benzoin'], base: ['Honey', 'Tonka bean', 'Tobacco'] } }
];

async function seed() {
  await connectDB();
  await User.updateOne(
    { email: process.env.ADMIN_EMAIL.toLowerCase() },
    { $set: { name: 'Administrator', role: 'admin', isActive: true, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12) } },
    { upsert: true }
  );

  for (const perfume of perfumes) {
    const { name, brand, gender, concentration, notes, featured, slug, originalVolumeMl, decantPrices, originalPrice } = perfume;
    await Product.updateOne(
      { slug },
      {
        $set: {
          name, brand, slug, gender, concentration,
          description: `${name} by ${brand}, a carefully curated original fragrance for discerning customers.`,
          images: [`/perfumes/${slug}.jpg`],
          notes,
          isFeatured: featured,
          isActive: true,
          variants: [
            { label: 'Dekant 2ml', type: 'dekant', volumeMl: 2, price: decantPrices[0], stock: 50, isActive: true },
            { label: 'Dekant 5ml', type: 'dekant', volumeMl: 5, price: decantPrices[1], stock: 35, isActive: true },
            { label: 'Dekant 10ml', type: 'dekant', volumeMl: 10, price: decantPrices[2], stock: 20, isActive: true },
            { label: 'Original bottle', type: 'original', volumeMl: originalVolumeMl, price: originalPrice, stock: 8, isActive: true }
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
