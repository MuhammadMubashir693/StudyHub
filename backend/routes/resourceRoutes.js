const express = require('express');
const resourceController = require('../controllers/resourceController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, resourceController.getResources);
router.get('/mine', protect, resourceController.getMyResources);
router.get('/:id', resourceController.getResourceById);
router.post('/', protect, upload.single('file'), resourceController.uploadResource);
router.post('/upload', protect, upload.single('file'), resourceController.uploadResource);
router.post('/:id/rate', protect, resourceController.rateResource);
router.put('/:id', protect, upload.single('file'), resourceController.updateResource);
router.delete('/:id', protect, resourceController.deleteResource);

module.exports = router;
