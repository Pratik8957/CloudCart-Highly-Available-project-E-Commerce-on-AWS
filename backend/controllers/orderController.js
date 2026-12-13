'use strict';
const { sequelize, Product, Order, OrderItem } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const { getIdentity } = require('../services/instanceMetadata');

const MAX_QTY = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateOrder(body) {
  const { customerName, customerEmail, items } = body || {};
  const name = typeof customerName === 'string' ? customerName.trim() : '';
  const email = typeof customerEmail === 'string' ? customerEmail.trim() : '';

  if (name.length < 2 || name.length > 100) throw new AppError(400, 'customerName must be 2 to 100 characters');
  if (email.length > 150 || !EMAIL.test(email)) throw new AppError(400, 'A valid customerEmail is required');
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new AppError(400, 'items must be a non-empty array (maximum 50 entries)');
  }

  const quantities = new Map(); // merge repeated products
  for (const item of items) {
    const { productId, quantity } = item || {};
    if (!Number.isInteger(productId) || productId < 1) throw new AppError(400, 'Each item needs a valid productId');
    if (!Number.isInteger(quantity) || quantity < 1) throw new AppError(400, 'Each item needs a quantity of 1 or more');
    const total = (quantities.get(productId) || 0) + quantity;
    if (total > MAX_QTY) throw new AppError(400, `Maximum ${MAX_QTY} units per product`);
    quantities.set(productId, total);
  }
  return { name, email, quantities };
}

async function createOrder(req, res) {
  const { name, email, quantities } = validateOrder(req.body);

  const order = await sequelize.transaction(async (transaction) => {
    // Lock rows in id order so concurrent checkouts on different servers cannot oversell or deadlock.
    const products = await Product.findAll({
      where: { id: [...quantities.keys()] },
      order: [['id', 'ASC']],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (products.length !== quantities.size) throw new AppError(400, 'One or more products do not exist');

    let totalPaise = 0; // integer arithmetic avoids rounding errors
    const lines = [];
    for (const product of products) {
      const quantity = quantities.get(product.id);
      if (product.stock < quantity) throw new AppError(409, `Not enough stock for ${product.name}`);
      totalPaise += Math.round(product.price * 100) * quantity; // price comes from the database, never the browser
      lines.push({ productId: product.id, quantity, price: product.price });
      await product.update({ stock: product.stock - quantity }, { transaction });
    }

    const created = await Order.create(
      { customerName: name, customerEmail: email, totalAmount: totalPaise / 100 },
      { transaction },
    );
    await OrderItem.bulkCreate(lines.map((line) => ({ ...line, orderId: created.id })), { transaction });
    return created;
  });

  const identity = await getIdentity().catch(() => null);
  res.status(201).json({
    id: order.id,
    status: order.status,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt,
    processedBy: identity && identity.instanceId,
  });
}

async function getOrder(req, res) {
  if (!UUID.test(req.params.id)) throw new AppError(400, 'Invalid order id');
  const order = await Order.findByPk(req.params.id, {
    include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['name', 'imageUrl'] }] }],
  });
  if (!order) throw new AppError(404, 'Order not found');

  const data = order.toJSON();
  data.customerEmail = data.customerEmail.replace(/^(.).*(@.*)$/, '$1***$2');
  res.json(data);
}

module.exports = { createOrder, getOrder };
