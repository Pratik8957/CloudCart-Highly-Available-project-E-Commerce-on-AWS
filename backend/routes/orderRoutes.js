'use strict';
const router = require('express').Router();
const controller = require('../controllers/orderController');

router.post('/', controller.createOrder);
router.get('/:id', controller.getOrder);

module.exports = router;
