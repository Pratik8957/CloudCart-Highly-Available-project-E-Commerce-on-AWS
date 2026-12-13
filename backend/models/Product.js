'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// DECIMAL columns arrive from MySQL as strings; expose them as numbers.
const asNumber = (field) => function get() {
  const value = this.getDataValue(field);
  return value === null || value === undefined ? value : Number(value);
};

module.exports = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, get: asNumber('price') },
  imageUrl: { type: DataTypes.STRING(255), allowNull: false },
  category: { type: DataTypes.STRING(50), allowNull: false },
  stock: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  rating: { type: DataTypes.DECIMAL(2, 1), allowNull: false, defaultValue: 0, get: asNumber('rating') },
}, { tableName: 'products', timestamps: false });
