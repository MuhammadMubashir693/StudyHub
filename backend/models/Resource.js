const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Resource title is required'], trim: true },
    description: { type: String, default: '', trim: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: [true, 'Course is required'] },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, default: '' },
    fileUrl: { type: String, default: '' },
    downloadUrl: { type: String, default: '' },
    filePublicId: { type: String, default: '' },
    fileResourceType: { type: String, default: 'raw' },
    storageProvider: { type: String, enum: ['cloudinary', 'external'], default: 'cloudinary' },
    fileType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    category: {
      type: String,
      enum: ['notes', 'past-paper', 'assignment', 'book', 'slides', 'cdf', 'external-link', 'other'],
      default: 'other',
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
