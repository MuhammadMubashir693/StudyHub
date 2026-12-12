const express = require('express');
const resourceController = require('../controllers/resourceController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', resourceController.getResources);
router.get('/:id', resourceController.getResourceById);
router.post('/', protect, upload.single('file'), resourceController.uploadResource);
router.post('/upload', protect, upload.single('file'), resourceController.uploadResource);
router.post('/:id/rate', protect, resourceController.rateResource);
router.delete('/:id', protect, resourceController.deleteResource);

module.exports = router;
