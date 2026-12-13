'use strict';
const { Op } = require('sequelize');
const { Product } = require('../models');
const { AppError } = require('../middleware/errorHandler');

const CATEGORIES = ['Electronics', 'Fashion', 'Accessories', 'Home & Living'];

function readCategory(value) {
  if (value === undefined || value === '') return null;
  if (!CATEGORIES.includes(value)) throw new AppError(400, `category must be one of: ${CATEGORIES.join(', ')}`);
  return value;
}

async function listProducts(req, res) {
  const category = readCategory(req.query.category);
  const products = await Product.findAll({ where: category ? { category } : {}, order: [['id', 'ASC']] });
  res.json(products);
}

async function searchProducts(req, res) {
  const q = req.query.q === undefined ? '' : req.query.q;
  if (typeof q !== 'string' || q.length > 100) throw new AppError(400, 'q must be text of at most 100 characters');

  const where = {};
  const category = readCategory(req.query.category);
  if (category) where.category = category;

  if (q.trim()) {
    const term = `%${q.trim().replace(/[\\%_]/g, '\\$&')}%`; // treat % and _ literally
    where[Op.or] = ['name', 'description', 'category'].map((field) => ({ [field]: { [Op.like]: term } }));
  }
  res.json(await Product.findAll({ where, order: [['id', 'ASC']] }));
}

async function getProduct(req, res) {
  if (!/^[1-9]\d{0,8}$/.test(req.params.id)) throw new AppError(400, 'Product id must be a positive integer');
  const product = await Product.findByPk(Number(req.params.id));
  if (!product) throw new AppError(404, 'Product not found');
  res.json(product);
}

module.exports = { listProducts, searchProducts, getProduct };
