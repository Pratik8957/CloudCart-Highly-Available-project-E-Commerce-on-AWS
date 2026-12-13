'use strict';
// Creates missing tables and inserts the catalogue. Safe to run repeatedly and on several
// instances at once. It never drops or alters existing tables.
if (require.main === module) require('dotenv').config({ quiet: true });
const { sequelize, Product } = require('../models');

const image = (file) => `/static/assets/images/${file}.svg`;
const item = (id, name, category, price, rating, file, description) => ({
  id, name, category, price, rating, description, imageUrl: image(file), stock: 100,
});

const PRODUCTS = [
  item(1, 'AeroSound Wireless Headphones', 'Electronics', 3499, 4.6, 'headphones', 'Over-ear Bluetooth headphones with deep bass, soft cushions and 30 hours of playback.'),
  item(2, 'Pulse Fit Smart Watch', 'Electronics', 4999, 4.4, 'smartwatch', 'Tracks heart rate, steps and sleep, with a bright display and 7-day battery.'),
  item(3, 'BoomBox Mini Speaker', 'Electronics', 1899, 4.3, 'speaker', 'Pocket-friendly splash-resistant speaker with surprisingly loud, clear sound.'),
  item(4, 'Nimbus 14 Ultrabook', 'Electronics', 52990, 4.7, 'laptop', 'Thin 14-inch laptop with 16 GB RAM and 512 GB SSD for study and work.'),
  item(5, 'Heritage Denim Jacket', 'Fashion', 2299, 4.5, 'jacket', 'Classic mid-wash denim jacket with a relaxed fit for all seasons.'),
  item(6, 'Everyday Cotton T-Shirt', 'Fashion', 599, 4.2, 'tshirt', 'Breathable 100% combed cotton tee that keeps its shape wash after wash.'),
  item(7, 'Stride Running Sneakers', 'Fashion', 2799, 4.6, 'sneakers', 'Lightweight cushioned running shoes with a breathable mesh upper.'),
  item(8, 'Sunday Bucket Hat', 'Fashion', 699, 4.1, 'hat', 'Soft cotton bucket hat that folds flat and shades you from the sun.'),
  item(9, 'Voyager Leather Backpack', 'Accessories', 3199, 4.7, 'backpack', 'Roomy backpack with a padded laptop sleeve and water-resistant finish.'),
  item(10, 'Coastline Polarized Sunglasses', 'Accessories', 1299, 4.3, 'sunglasses', 'UV400 polarized lenses in a sturdy, lightweight frame.'),
  item(11, 'Slimfold Leather Wallet', 'Accessories', 899, 4.4, 'wallet', 'Genuine leather bifold with RFID protection and six card slots.'),
  item(12, 'HydroSteel Water Bottle', 'Accessories', 749, 4.8, 'bottle', 'Insulated 750 ml steel bottle: cold for 24 hours, hot for 12.'),
  item(13, 'Glow Ceramic Table Lamp', 'Home & Living', 1599, 4.5, 'lamp', 'Warm-light bedside lamp with a ceramic base and linen shade.'),
  item(14, 'Verdant Indoor Plant', 'Home & Living', 499, 4.6, 'plant', 'Easy-care air-purifying plant supplied in a minimalist pot.'),
  item(15, 'Morning Mug Set', 'Home & Living', 649, 4.4, 'mugs', 'Set of two glazed stoneware mugs, microwave and dishwasher safe.'),
  item(16, 'CloudSoft Cushion', 'Home & Living', 549, 4.2, 'cushion', 'Plump accent cushion with a removable, washable cover.'),
];

async function initializeDatabase() {
  // A MySQL named lock makes booting instances take turns. The transaction pins one connection
  // so the lock is taken and released on the same session.
  await sequelize.transaction(async (transaction) => {
    const [rows] = await sequelize.query("SELECT GET_LOCK('cloudcart_init', 60) AS acquired", { transaction });
    if (Number(rows[0].acquired) !== 1) throw new Error('Could not acquire the initialization lock');
    try {
      await sequelize.sync(); // CREATE TABLE IF NOT EXISTS only (no force, no alter)
      await Product.bulkCreate(PRODUCTS, { ignoreDuplicates: true }); // existing rows are kept
    } finally {
      await sequelize.query("SELECT RELEASE_LOCK('cloudcart_init')", { transaction });
    }
  });
}

module.exports = { initializeDatabase };

if (require.main === module) {
  initializeDatabase()
    .then(() => console.log('Database initialized'))
    .catch((error) => { console.error(error); process.exitCode = 1; })
    .finally(() => sequelize.close());
}
