'use strict';
// Prints the latest orders straight from MySQL (used for Demo 3).
require('dotenv').config({ quiet: true });
const { sequelize } = require('../models');

(async () => {
  try {
    const [orders] = await sequelize.query(
      'SELECT id, customerName, customerEmail, totalAmount, status, createdAt FROM orders ORDER BY createdAt DESC LIMIT 5',
    );
    console.log('\nLatest orders (table: orders)');
    console.table(orders);

    const [items] = await sequelize.query(`
      SELECT LEFT(i.orderId, 8) AS orderId, p.name AS product, i.quantity, i.price
      FROM order_items i
      JOIN products p ON p.id = i.productId
      JOIN orders o ON o.id = i.orderId
      ORDER BY o.createdAt DESC, i.id LIMIT 15`);
    console.log('Latest order items (table: order_items)');
    console.table(items);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
