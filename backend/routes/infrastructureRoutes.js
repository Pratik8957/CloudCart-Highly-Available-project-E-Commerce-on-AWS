'use strict';
const router = require('express').Router();
const controller = require('../controllers/infrastructureController');

router.get('/instance-info', controller.instanceInfo);
router.get('/health', controller.health);

module.exports = router;
