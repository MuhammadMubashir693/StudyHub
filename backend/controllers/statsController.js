const User = require('../models/User');
const Course = require('../models/Course');
const Resource = require('../models/Resource');

exports.getPublicStats = async (req, res) => {
  try {
    const [accounts, courses, resources] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Resource.countDocuments({ status: 'approved' }),
    ]);
    res.json({ stats: { accounts, courses, resources } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
