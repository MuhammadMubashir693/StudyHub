const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Course title is required'], trim: true },
    code: { type: String, required: [true, 'Course code is required'], unique: true, uppercase: true, trim: true },
    description: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true },
    instructor: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
