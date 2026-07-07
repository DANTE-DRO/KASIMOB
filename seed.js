// ==============================================
// KASIMOB - Seed 100+ Demo Products
// ==============================================
const db = require('./db');

const clothesImages = [
  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600',
  'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600',
  'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=600',
  'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=600',
  'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=600',
  'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600',
  'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600',
  'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=600',
  'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600',
  'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600',
  'https://images.unsplash.com/photo-1554568218-0f1715e72254?w=600',
];

const dressImages = [
  'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600',
  'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600',
  'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=600',
  'https://images.unsplash.com/photo-1583496661160-fb5886a13d47?w=600',
  'https://images.unsplash.com/photo-1568252542512-9fe8fe6d876c?w=600',
  'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600',
  'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600',
  'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600',
];

const shoesImages = [
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
  'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600',
  'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600',
  'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600',
  'https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=600',
  'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600',
  'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600',
  'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600',
  'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=600',
  'https://images.unsplash.com/photo-1595341888016-a392ef81b7de?w=600',
  'https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=600',
  'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=600',
];

const bagsImages = [
  'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600',
  'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600',
  'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600',
  'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=600',
  'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600',
  'https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600',
  'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600',
  'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=600',
  'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=600',
  'https://images.unsplash.com/photo-1559563458-527698bf5295?w=600',
];

const kidsImages = [
  'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600',
  'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=600',
  'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=600',
  'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=600',
  'https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=600',
  'https://images.unsplash.com/photo-1543854589-fdd815f176e0?w=600',
];

const pick = (arr, i) => arr[i % arr.length];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const products = [];
let idCounter = 1;

const brands = ['Zara', 'Nike', 'Adidas', 'Gucci', 'Louis Vuitton', 'H&M', 'Puma', 'Kasimob', 'Levi\'s', 'Tommy Hilfiger'];
const clothingSizes = JSON.stringify(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
const shoeSizes = JSON.stringify(['38', '39', '40', '41', '42', '43', '44', '45']);
const colors = JSON.stringify(['Black', 'White', 'Gold', 'Red', 'Blue', 'Grey', 'Beige']);

// ---- Men's Clothing (20) ----
const mensItems = [
  'Slim Fit Cotton T-Shirt', 'Classic Denim Jeans', 'Casual Polo Shirt', 'Formal White Shirt',
  'Wool Blend Blazer', 'Chino Trousers', 'Hooded Sweatshirt', 'Bomber Jacket',
  'Leather Biker Jacket', 'Cashmere Sweater', 'Linen Summer Shirt', 'Track Suit Set',
  'Cargo Pants', 'Turtleneck Sweater', 'Vintage Graphic Tee', 'Long Sleeve Henley',
  'Silk Dress Shirt', 'Wool Coat', 'Sports Vest', 'Designer Hoodie'
];
mensItems.forEach((name, i) => {
  const price = rand(1200, 8500);
  products.push({
    name: `${name} - Men's`,
    description: `Premium quality ${name.toLowerCase()} designed for the modern gentleman. Made from high-grade materials for lasting comfort and style.`,
    price,
    old_price: price + rand(500, 2000),
    category: 'clothing',
    subcategory: 'men',
    image: pick(clothesImages, i),
    stock: rand(20, 200),
    rating: (Math.random() * 1 + 4).toFixed(1),
    reviews: rand(15, 450),
    featured: i < 4 ? 1 : 0,
    sizes: clothingSizes,
    colors,
    brand: pick(brands, i),
    sku: `KSM-MC-${1000 + i}`
  });
});

// ---- Women's Clothing (25) ----
const womensItems = [
  'Elegant Evening Dress', 'Floral Summer Dress', 'Silk Blouse', 'High-Waist Jeans',
  'Pleated Midi Skirt', 'Cashmere Cardigan', 'Off-Shoulder Top', 'Wrap Maxi Dress',
  'Denim Jacket', 'Yoga Leggings', 'Crop Top Set', 'Trench Coat',
  'Sequin Party Dress', 'Boho Peasant Blouse', 'Bodycon Cocktail Dress', 'Palazzo Pants',
  'Ribbed Knit Sweater', 'A-Line Skirt', 'Faux Fur Coat', 'Little Black Dress',
  'Kimono Cardigan', 'Puffer Vest', 'Satin Slip Dress', 'Tailored Blazer',
  'Boyfriend Jeans'
];
womensItems.forEach((name, i) => {
  const price = rand(1500, 12000);
  const isDress = name.toLowerCase().includes('dress') || name.toLowerCase().includes('skirt');
  products.push({
    name: `${name} - Women's`,
    description: `Chic and stylish ${name.toLowerCase()}, perfect for any occasion. Crafted with premium fabrics that flatter every silhouette.`,
    price,
    old_price: price + rand(800, 3000),
    category: 'clothing',
    subcategory: 'women',
    image: isDress ? pick(dressImages, i) : pick(clothesImages, i + 3),
    stock: rand(15, 180),
    rating: (Math.random() * 1 + 4).toFixed(1),
    reviews: rand(25, 620),
    featured: i < 5 ? 1 : 0,
    sizes: clothingSizes,
    colors,
    brand: pick(brands, i + 2),
    sku: `KSM-WC-${2000 + i}`
  });
});

// ---- Kids Clothing (15) ----
const kidsItems = [
  'Cartoon Print T-Shirt', 'Denim Overalls', 'Princess Dress', 'School Uniform Set',
  'Winter Jacket', 'Cotton Pajama Set', 'Sports Tracksuit', 'Cute Hoodie',
  'Party Frock', 'Boys Formal Shirt', 'Girls Tutu Skirt', 'Kids Sweater',
  'Baby Romper', 'Toddler Jumpsuit', 'Kids Raincoat'
];
kidsItems.forEach((name, i) => {
  const price = rand(600, 3500);
  products.push({
    name: `${name} - Kids`,
    description: `Adorable and comfortable ${name.toLowerCase()} for your little ones. Soft, safe, and durable fabrics.`,
    price,
    old_price: price + rand(300, 1000),
    category: 'clothing',
    subcategory: 'kids',
    image: pick(kidsImages, i),
    stock: rand(30, 150),
    rating: (Math.random() * 1 + 4).toFixed(1),
    reviews: rand(10, 280),
    featured: i < 2 ? 1 : 0,
    sizes: JSON.stringify(['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y']),
    colors,
    brand: pick(brands, i + 5),
    sku: `KSM-KC-${3000 + i}`
  });
});

// ---- Shoes (25) ----
const shoeItems = [
  'Classic White Sneakers', 'Running Sports Shoes', 'Leather Oxford Shoes', 'Suede Loafers',
  'High-Top Basketball Shoes', 'Elegant Stiletto Heels', 'Comfortable Flats', 'Ankle Boots',
  'Knee-High Boots', 'Slip-On Canvas Shoes', 'Formal Derby Shoes', 'Chunky Platform Sneakers',
  'Ballet Flats', 'Wedge Sandals', 'Gladiator Sandals', 'Chelsea Boots',
  'Combat Boots', 'Espadrilles', 'Moccasins', 'Trail Hiking Boots',
  'Pointed Toe Pumps', 'Trendy Mules', 'Kids Light-Up Sneakers', 'Beach Flip Flops',
  'Designer Loafers'
];
shoeItems.forEach((name, i) => {
  const price = rand(1800, 15000);
  const sub = i < 10 ? 'men' : (i < 20 ? 'women' : 'kids');
  products.push({
    name,
    description: `Step out in style with these premium ${name.toLowerCase()}. Superior comfort meets timeless design.`,
    price,
    old_price: price + rand(600, 3500),
    category: 'shoes',
    subcategory: sub,
    image: pick(shoesImages, i),
    stock: rand(20, 150),
    rating: (Math.random() * 1 + 4).toFixed(1),
    reviews: rand(30, 850),
    featured: i < 6 ? 1 : 0,
    sizes: shoeSizes,
    colors,
    brand: pick(brands, i),
    sku: `KSM-SH-${4000 + i}`
  });
});

// ---- Bags (20) ----
const bagItems = [
  'Luxury Leather Handbag', 'Designer Tote Bag', 'Crossbody Sling Bag', 'Elegant Clutch Purse',
  'Backpack for Travel', 'Laptop Business Bag', 'Mini Shoulder Bag', 'Weekender Duffel Bag',
  'Bucket Bag', 'Satchel Bag', 'Hobo Bag', 'Chain Strap Evening Bag',
  'Canvas Beach Tote', 'Fanny Pack Waist Bag', 'Messenger Bag', 'Quilted Handbag',
  'Straw Summer Bag', 'Envelope Clutch', 'Gym Sports Bag', 'School Backpack'
];
bagItems.forEach((name, i) => {
  const price = rand(1500, 18000);
  products.push({
    name,
    description: `Elevate your look with this stunning ${name.toLowerCase()}. Spacious, stylish, and built to last.`,
    price,
    old_price: price + rand(800, 4000),
    category: 'bags',
    subcategory: i % 2 === 0 ? 'women' : 'unisex',
    image: pick(bagsImages, i),
    stock: rand(15, 120),
    rating: (Math.random() * 1 + 4).toFixed(1),
    reviews: rand(20, 500),
    featured: i < 5 ? 1 : 0,
    sizes: JSON.stringify(['One Size']),
    colors,
    brand: pick(brands, i + 3),
    sku: `KSM-BG-${5000 + i}`
  });
});

// ---- Insert ----
const existing = db.prepare('SELECT COUNT(*) as c FROM products').get();
if (existing.c > 0) {
  console.log(`ℹ️  Products already seeded (${existing.c} items). Skipping.`);
  process.exit(0);
}

const insert = db.prepare(`
  INSERT INTO products (name, description, price, old_price, category, subcategory, image, stock, rating, reviews, featured, sizes, colors, brand, sku)
  VALUES (@name, @description, @price, @old_price, @category, @subcategory, @image, @stock, @rating, @reviews, @featured, @sizes, @colors, @brand, @sku)
`);

const insertMany = db.transaction((items) => {
  for (const p of items) insert.run(p);
});

insertMany(products);
console.log(`✅ Seeded ${products.length} products successfully`);
process.exit(0);
