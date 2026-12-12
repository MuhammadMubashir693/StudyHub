const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/signup', authController.register);
router.post('/login', authController.login);
router.get('/me', protect, authController.getMe);
router.get('/profile', protect, authController.getMe);
router.put('/profile', protect, authController.updateProfile);

module.exports = router;
