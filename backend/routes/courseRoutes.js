const express = require('express');
const courseController = require('../controllers/courseController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', courseController.getCourses);
router.get('/:id', courseController.getCourseById);
router.post('/', protect, adminOnly, courseController.createCourse);
router.put('/:id', protect, adminOnly, courseController.updateCourse);
router.delete('/:id', protect, adminOnly, courseController.deleteCourse);

module.exports = router;
