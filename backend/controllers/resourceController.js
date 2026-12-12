const Resource = require('../models/Resource');
const Course = require('../models/Course');
const Rating = require('../models/Rating');
const { uploadBuffer, deleteFile } = require('../config/cloudinary');
const writeAdminLog = require('../utils/writeAdminLog');
const { validateRequiredString } = require('../utils/validators');

const allowedResourceCategories = [
  'notes',
  'past-paper',
  'assignment',
  'book',
  'slides',
  'cdf',
  'external-link',
  'other',
];

exports.getResources = async (req, res) => {
  try {
    const filter = { status: 'approved' };
    if (req.query.course) filter.course = req.query.course;
    if (req.query.category) filter.category = req.query.category;
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const search = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingCourses = await Course.find({
        $or: [{ title: { $regex: search, $options: 'i' } }, { code: { $regex: search, $options: 'i' } }],
      }).select('_id');
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { course: { $in: matchingCourses.map((course) => course._id) } },
      ];
    }
    const resources = await Resource.find(filter)
      .populate('course', 'title code')
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });
    res.json({ resources });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyResources = async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user._id })
      .populate('course', 'title code')
      .sort({ createdAt: -1 });
    res.json({ resources });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('course', 'title code')
      .populate('uploadedBy', 'name');
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    if (resource.status !== 'approved' && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ message: 'Resource not found' });
    }
    const ratings = await Rating.aggregate([
      { $match: { resource: resource._id } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    res.json({ resource, rating: ratings[0] || { average: 0, count: 0 } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadResource = async (req, res) => {
  let uploadedFile;
  let resourceSaved = false;
  try {
    const { title, description, course, category } = req.body;
    if (!validateRequiredString(title)) {
      return res.status(400).json({ message: 'Resource title is required' });
    }
    if (category && !allowedResourceCategories.includes(category)) {
      return res.status(400).json({ message: 'Invalid resource category' });
    }
    if (!await Course.findById(course)) {
      return res.status(400).json({ message: 'Valid course is required' });
    }
    if (!req.file) return res.status(400).json({ message: 'File is required' });

    uploadedFile = await uploadBuffer(req.file.buffer);
    const resource = await Resource.create({
      title: title.trim(),
      description: description || '',
      course,
      category: category || 'other',
      uploadedBy: req.user._id,
      fileName: req.file.originalname,
      fileUrl: uploadedFile.secure_url,
      filePublicId: uploadedFile.public_id,
      fileResourceType: uploadedFile.resource_type,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
    });
    resourceSaved = true;
    await resource.populate('course', 'title code');
    res.status(201).json({ resource });
  } catch (error) {
    if (uploadedFile && !resourceSaved) {
      try {
        await deleteFile(uploadedFile.public_id, uploadedFile.resource_type);
      } catch (cleanupError) {
        console.error('Failed to clean up Cloudinary upload:', cleanupError);
      }
    }
    res.status(500).json({ message: error.message });
  }
};

exports.updateResource = async (req, res) => {
  let uploadedFile;
  let resourceSaved = false;
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const isOwner = resource.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed to edit this resource' });
    }

    const { title, description, course, category } = req.body;
    if (title !== undefined && !validateRequiredString(title)) {
      return res.status(400).json({ message: 'Resource title cannot be empty' });
    }
    if (category !== undefined && !allowedResourceCategories.includes(category)) {
      return res.status(400).json({ message: 'Invalid resource category' });
    }
    if (course !== undefined && !await Course.findById(course)) {
      return res.status(400).json({ message: 'Valid course is required' });
    }

    const previousFile = {
      publicId: resource.filePublicId,
      resourceType: resource.fileResourceType,
      storageProvider: resource.storageProvider,
    };

    if (title !== undefined) resource.title = title.trim();
    if (description !== undefined) resource.description = description;
    if (course !== undefined) resource.course = course;
    if (category !== undefined) resource.category = category;

    if (req.file) {
      uploadedFile = await uploadBuffer(req.file.buffer);
      resource.fileName = req.file.originalname;
      resource.fileUrl = uploadedFile.secure_url;
      resource.filePublicId = uploadedFile.public_id;
      resource.fileResourceType = uploadedFile.resource_type;
      resource.storageProvider = 'cloudinary';
      resource.fileType = req.file.mimetype;
      resource.fileSize = req.file.size;
    }

    resource.status = 'pending';
    await resource.save();
    resourceSaved = true;

    if (
      uploadedFile &&
      previousFile.storageProvider === 'cloudinary' &&
      previousFile.publicId
    ) {
      await deleteFile(previousFile.publicId, previousFile.resourceType);
    }
    if (req.user.role === 'admin') {
      await writeAdminLog(req.user._id, 'resource.update', 'resource', resource._id, {
        title: resource.title,
        fileReplaced: Boolean(uploadedFile),
      });
    }
    await resource.populate('course', 'title code');
    return res.json({ resource });
  } catch (error) {
    if (uploadedFile && !resourceSaved) {
      try {
        await deleteFile(uploadedFile.public_id, uploadedFile.resource_type);
      } catch (cleanupError) {
        console.error('Failed to clean up replacement Cloudinary upload:', cleanupError);
      }
    }
    return res.status(500).json({ message: error.message });
  }
};

exports.deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    const isOwner = resource.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed to delete this resource' });
    }

    if (resource.storageProvider === 'cloudinary' && resource.filePublicId) {
      await deleteFile(resource.filePublicId, resource.fileResourceType);
    }
    await Rating.deleteMany({ resource: resource._id });
    await resource.deleteOne();
    if (req.user.role === 'admin') {
      await writeAdminLog(req.user._id, 'resource.delete', 'resource', resource._id, {
        title: resource.title,
      });
    }
    res.json({ message: 'Resource deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.rateResource = async (req, res) => {
  try {
    const ratingValue = Number(req.body.rating);
    if (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
      return res.status(400).json({ message: 'Rating must be an integer from 1 to 5' });
    }
    if (!await Resource.findById(req.params.id)) {
      return res.status(404).json({ message: 'Resource not found' });
    }
    const rating = await Rating.findOneAndUpdate(
      { resource: req.params.id, user: req.user._id },
      { rating: ratingValue },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ rating });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
