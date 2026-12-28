// Početni katalog iz novog dizajna. Cijene su u RSD.
// Slug je ujedno naziv fotografije: <slug>-foto.webp.
const perfumes = [
  {
    slug: 'angels', name: 'Angels’ Share', brand: 'Kilian', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#d98a34', liquidColor: '#c4680f',
    notes: { top: ['Konjak'], heart: ['Cimet', 'Hrast', 'Tonka'], base: ['Sandalovina', 'Pralina', 'Vanila'] },
    prices: { 5: 2700, 10: 5100 }, bottle: { volumeMl: 50, price: 26500 }
  },
  {
    slug: 'althair', name: 'Althaïr', brand: 'Parfums de Marly', gender: 'muski', isFeatured: true,
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#c8692f', liquidColor: '#d08a3c',
    notes: { top: ['Cimet', 'Kardamom', 'Narandžin cvijet', 'Bergamot'], heart: ['Burbon vanila', 'Elemi'], base: ['Pralina', 'Gvajak', 'Ambroksan', 'Mošus'] },
    prices: { 5: 2400, 10: 4400 }, bottle: { volumeMl: 125, price: 33900 }
  },
  {
    slug: 'eclaire', name: 'Eclaire', brand: 'Lattafa', gender: 'zenski',
    houseType: 'arapski', scentFamily: 'Topli', accentColor: '#c99a7c', liquidColor: '#dcb27a',
    notes: { top: ['Karamela', 'Mlijeko', 'Šećer'], heart: ['Med', 'Bijelo cvijeće'], base: ['Vanila', 'Pralina', 'Mošus'] },
    prices: { 5: 400, 10: 700 }, bottle: { volumeMl: 100, price: 4200 }
  },
  {
    slug: 'baccarat', name: 'Baccarat Rouge 540', brand: 'Maison Francis Kurkdjian', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#c22c3c', liquidColor: '#d99a4a',
    notes: { top: ['Jasmin', 'Šafran'], heart: ['Kedar'], base: ['Ambra'] },
    prices: { 5: 2900, 10: 5400 }, bottle: { volumeMl: 70, price: 33900 }
  },
  {
    slug: 'asad', name: 'Asad', brand: 'Lattafa', gender: 'muski',
    houseType: 'arapski', scentFamily: 'Topli', accentColor: '#d6a04a', liquidColor: '#c4781c',
    notes: { top: ['Crni biber', 'Ananas', 'Duvan'], heart: ['Kafa', 'Pačuli', 'Iris'], base: ['Ambra', 'Vanila', 'Benzoin'] },
    prices: { 5: 350, 10: 600 }, bottle: { volumeMl: 100, price: 3200 }
  },
  {
    slug: 'jadore', name: 'J’adore', brand: 'Dior', gender: 'zenski',
    houseType: 'dizajnerski', scentFamily: 'Cvjetni', accentColor: '#e8a83e', liquidColor: '#e0922a',
    notes: { top: ['Ylang-ylang'], heart: ['Damascenska ruža'], base: ['Jasmin'] },
    prices: { 5: 1300, 10: 2400 }, bottle: { volumeMl: 100, price: 17900 }
  },
  {
    slug: 'naxos', name: 'Naxos', brand: 'Xerjoff', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#d9b23c', liquidColor: '#c9971c',
    notes: { top: ['Bergamot', 'Limun', 'Lavanda'], heart: ['Jasmin', 'Cimet', 'Med'], base: ['Duvan', 'Tonka', 'Vanila'] },
    prices: { 5: 2400, 10: 4500 }, bottle: { volumeMl: 100, price: 29900 }
  },
  {
    slug: 'aventus', name: 'Aventus', brand: 'Creed', gender: 'muski',
    houseType: 'niche', scentFamily: 'Voćni', accentColor: '#8fa39a', liquidColor: '#cfc88a',
    notes: { top: ['Bergamot', 'Jabuka', 'Crna ribizla'], heart: ['Ananas', 'Pačuli', 'Jasmin'], base: ['Breza', 'Mošus', 'Hrastova mahovina'] },
    prices: { 5: 2700, 10: 4900 }, bottle: { volumeMl: 100, price: 37900 }
  },
  {
    slug: 'sauvage', name: 'Sauvage', brand: 'Dior', gender: 'muski', isFeatured: true,
    houseType: 'dizajnerski', scentFamily: 'Svježi', accentColor: '#3a78bd', liquidColor: '#5f93bd',
    notes: { top: ['Bergamot'], heart: ['Pačuli'], base: ['Vanila'] },
    prices: { 5: 1200, 10: 2200 }, bottle: { volumeMl: 100, price: 14900 }
  },
  {
    slug: 'phantom', name: 'Black Phantom', brand: 'Kilian', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#b08a4e', liquidColor: '#b79a3a',
    notes: { top: ['Rum', 'Karamela'], heart: ['Kafa'], base: ['Šećerna trska', 'Sandalovina', 'Vetiver'] },
    prices: { 5: 2600, 10: 4800 }, bottle: { volumeMl: 50, price: 26500 }
  },
  {
    slug: 'khamrah', name: 'Khamrah', brand: 'Lattafa', gender: 'unisex', isFeatured: true,
    houseType: 'arapski', scentFamily: 'Topli', accentColor: '#dc7424', liquidColor: '#c25a0c',
    notes: { top: ['Cimet', 'Muškatni orah', 'Bergamot'], heart: ['Hurma', 'Pralina', 'Tuberoza'], base: ['Vanila', 'Tonka', 'Benzoin'] },
    prices: { 5: 400, 10: 700 }, bottle: { volumeMl: 100, price: 4200 }
  },
  {
    slug: 'silver', name: 'Silver Mountain Water', brand: 'Creed', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Svježi', accentColor: '#b9cbdc', liquidColor: '#d3dccb',
    notes: { top: ['Bergamot', 'Mandarina', 'Neroli'], heart: ['Zeleni čaj', 'Crna ribizla'], base: ['Sandalovina', 'Mošus'] },
    prices: { 5: 2500, 10: 4600 }, bottle: { volumeMl: 100, price: 36900 }
  },
  {
    slug: 'padrino', name: 'Il Padrino', brand: 'Sospiro', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Topli', accentColor: '#a8482c', liquidColor: '#a4481a',
    notes: { top: ['Tamni rum', 'Amareto', 'Crna ribizla'], heart: ['Pačuli', 'Ambra', 'Sandalovina'], base: ['Labdanum', 'Vanila', 'Benzoin'] },
    prices: { 5: 2300, 10: 4300 }, bottle: { volumeMl: 100, price: 26900 }
  },
  {
    slug: 'aqua', name: 'Aqua Universalis', brand: 'Maison Francis Kurkdjian', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Svježi', accentColor: '#a9bcc8', liquidColor: '#dcdcc4',
    notes: { top: ['Bergamot', 'Limun'], heart: ['Đurđevak', 'Pajasmin'], base: ['Mošus', 'Svijetla drva'] },
    prices: { 5: 2400, 10: 4400 }, bottle: { volumeMl: 70, price: 26900 }
  },
  {
    slug: 'bois', name: 'Bois Doré', brand: 'Van Cleef & Arpels', gender: 'unisex',
    houseType: 'niche', scentFamily: 'Drvenasti', accentColor: '#b8743f', liquidColor: '#c4822c',
    notes: { top: ['Biber', 'Mineralne note'], heart: ['Kedar', 'Vanila'], base: ['Tonka', 'Bijeli mošus'] },
    prices: { 5: 2100, 10: 3900 }, bottle: { volumeMl: 75, price: 19900 }
  }
];

const setDiscounts = [{ minItems: 3, percent: 10 }, { minItems: 5, percent: 15 }, { minItems: 7, percent: 20 }];

const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// Pretvara zapis iz kataloga u oblik modela Product. Zalihe su nasumične.
function toProduct({ prices, bottle, ...perfume }) {
  return {
    isFeatured: false, // izdvojeni parfem stoji na slici svoje kategorije na početnoj
    ...perfume,
    concentration: 'EDP',
    description: '',
    images: [],
    isActive: true,
    variants: [
      { label: 'Dekant 5ml', type: 'dekant', volumeMl: 5, price: prices[5], stock: random(10, 40), isActive: true },
      { label: 'Dekant 10ml', type: 'dekant', volumeMl: 10, price: prices[10], stock: random(5, 25), isActive: true },
      { label: `Original ${bottle.volumeMl}ml`, type: 'original', volumeMl: bottle.volumeMl, price: bottle.price, stock: random(1, 8), isActive: true }
    ]
  };
}

module.exports = { perfumes, setDiscounts, toProduct };
