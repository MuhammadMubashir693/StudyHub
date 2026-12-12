const User = require('../models/User');
const Course = require('../models/Course');
const Resource = require('../models/Resource');
const Rating = require('../models/Rating');
const AdminLog = require('../models/AdminLog');
const ContactMessage = require('../models/ContactMessage');
const { deleteFile } = require('../config/cloudinary');
const writeAdminLog = require('../utils/writeAdminLog');

exports.getLogs = async (req, res) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 100);
    const [logs, total] = await Promise.all([
      AdminLog.find()
        .populate('actor', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      AdminLog.countDocuments(),
    ]);
    res.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const [users, courses, resources, pending] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Resource.countDocuments(),
      Resource.countDocuments({ status: 'pending' }),
    ]);
    res.json({ stats: { users, courses, resources, pending } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    if (!['student', 'admin'].includes(req.body.role)) {
      return res.status(400).json({ message: 'Role must be student or admin' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    await writeAdminLog(req.user._id, 'user.role.update', 'user', user._id, {
      role: user.role,
    });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const resources = await Resource.find({ uploadedBy: user._id });
    for (const resource of resources) {
      if (resource.storageProvider === 'cloudinary' && resource.filePublicId) {
        await deleteFile(resource.filePublicId, resource.fileResourceType);
      }
    }
    await Rating.deleteMany({ resource: { $in: resources.map((resource) => resource._id) } });
    await Resource.deleteMany({ uploadedBy: user._id });
    await user.deleteOne();
    await writeAdminLog(req.user._id, 'user.delete', 'user', user._id, {
      email: user.email,
      deletedResources: resources.length,
    });
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPendingResources = async (req, res) => {
  try {
    const resources = await Resource.find({ status: 'pending' })
      .populate('course', 'title code')
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ resources });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.reviewResource = async (req, res) => {
  try {
    if (!['approved', 'rejected'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    const previousStatus = resource.status;
    resource.status = req.body.status;
    await resource.save();
    await writeAdminLog(req.user._id, 'resource.review', 'resource', resource._id, {
      from: previousStatus,
      to: resource.status,
      title: resource.title,
    });
    res.json({ resource });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
