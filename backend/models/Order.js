'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Order', {
  // UUIDs stop visitors from guessing other people's order numbers.
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  customerName: { type: DataTypes.STRING(100), allowNull: false },
  customerEmail: { type: DataTypes.STRING(150), allowNull: false },
  totalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    get() { return Number(this.getDataValue('totalAmount')); },
  },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'CONFIRMED' },
}, { tableName: 'orders', timestamps: true, updatedAt: false });
