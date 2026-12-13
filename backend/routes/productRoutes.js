'use strict';
const router = require('express').Router();
const controller = require('../controllers/productController');

router.get('/', controller.listProducts);
router.get('/search', controller.searchProducts); // must come before /:id
router.get('/:id', controller.getProduct);

module.exports = router;
