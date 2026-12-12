const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', adminController.getDashboardStats);
router.get('/dashboard', adminController.getDashboardStats);
router.get('/logs', adminController.getLogs);
router.get('/messages', adminController.getContactMessages);
router.get('/users', adminController.getUsers);
router.put('/users/:id', adminController.updateUser);
router.put('/users/:id/role', adminController.updateUserRole);
router.patch('/users/:id/role', adminController.updateUserRole);
router.delete('/users/:id', adminController.deleteUser);
router.get('/resources/pending', adminController.getPendingResources);
router.put('/resources/:id/review', adminController.reviewResource);
router.patch('/resources/:id/review', adminController.reviewResource);

module.exports = router;
