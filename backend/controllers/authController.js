const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isValidEmail, validatePassword, validateRequiredString } = require('../utils/validators');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!validateRequiredString(name, 2)) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const user = await User.create({ name: name.trim(), email: normalizedEmail, password });
    return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!isValidEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getMe = (req, res) => res.json({ user: publicUser(req.user) });

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (name !== undefined && !validateRequiredString(name, 2)) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }
    if (email !== undefined && !isValidEmail(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    if (email) {
      const exists = await User.findOne({
        email: email.trim().toLowerCase(),
        _id: { $ne: req.user._id },
      });
      if (exists) return res.status(409).json({ message: 'Email is already in use' });
    }

    if (name !== undefined) req.user.name = name.trim();
    if (email !== undefined) req.user.email = email.trim().toLowerCase();
    await req.user.save();
    return res.json({ user: publicUser(req.user) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
