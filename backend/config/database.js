'use strict';
const fs = require('fs');
const { Sequelize } = require('sequelize');

const missing = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const dialectOptions = { connectTimeout: 10000 };
if (process.env.DB_SSL_CA) {
  // Encrypt the connection and verify the RDS certificate.
  dialectOptions.ssl = { ca: fs.readFileSync(process.env.DB_SSL_CA, 'utf8'), rejectUnauthorized: true };
}

const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  logging: false,
  dialectOptions,
  pool: { max: 10, min: 0, acquire: 20000, idle: 10000 },
});

module.exports = sequelize;
