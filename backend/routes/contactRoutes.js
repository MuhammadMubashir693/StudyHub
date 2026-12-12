const express = require('express');
const contactController = require('../controllers/contactController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', optionalAuth, contactController.createContactMessage);

module.exports = router;
