const Course = require('../models/Course');
const Resource = require('../models/Resource');
const Rating = require('../models/Rating');
const { deleteFile } = require('../config/cloudinary');
const writeAdminLog = require('../utils/writeAdminLog');
const { validateRequiredString } = require('../utils/validators');

exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ code: 1 });
    res.json({ courses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const resources = await Resource.find({ course: course._id, status: 'approved' })
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });
    res.json({ course, resources });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const { title, code, description, department, instructor } = req.body;
    if (!validateRequiredString(title) || !validateRequiredString(code)) {
      return res.status(400).json({ message: 'Title and course code are required' });
    }
    const existing = await Course.findOne({ code: code.trim().toUpperCase() });
    if (existing) return res.status(409).json({ message: 'Course code already exists' });
    const course = await Course.create({ title: title.trim(), code: code.trim(), description, department, instructor });
    await writeAdminLog(req.user._id, 'course.create', 'course', course._id, {
      title: course.title,
      code: course.code,
    });
    res.status(201).json({ course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const allowed = ['title', 'code', 'description', 'department', 'instructor'];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });
    if (updates.title !== undefined && !validateRequiredString(updates.title)) {
      return res.status(400).json({ message: 'Course title cannot be empty' });
    }
    if (updates.code !== undefined) updates.code = updates.code.trim().toUpperCase();
    const course = await Course.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    await writeAdminLog(req.user._id, 'course.update', 'course', course._id, {
      fields: Object.keys(updates),
    });
    res.json({ course });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const resources = await Resource.find({ course: course._id });
    for (const resource of resources) {
      if (resource.storageProvider === 'cloudinary' && resource.filePublicId) {
        await deleteFile(resource.filePublicId, resource.fileResourceType);
      }
    }
    await Rating.deleteMany({ resource: { $in: resources.map((resource) => resource._id) } });
    await Resource.deleteMany({ course: course._id });
    await course.deleteOne();
    await writeAdminLog(req.user._id, 'course.delete', 'course', course._id, {
      title: course.title,
      deletedResources: resources.length,
    });
    res.json({ message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
