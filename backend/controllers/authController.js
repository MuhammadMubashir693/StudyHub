const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { createSmtpTransport, sendPasswordResetEmail } = require('../utils/emailService');
const { isValidEmail, validatePassword, validateRequiredString } = require('../utils/validators');

const passwordResetResponse = {
  message: 'If an account exists for that email, a password reset link will be sent.',
};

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

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Valid email is required' });
  }

  let transporter;
  try {
    transporter = createSmtpTransport();
  } catch (error) {
    console.error('Password reset email configuration error:', error.message);
    return res.status(503).json({ message: 'Password reset email is not configured. Contact support.' });
  }

  let user;
  try {
    user = await User.findOne({ email: email.trim().toLowerCase() });
  } catch (error) {
    console.error('Password reset lookup failed:', error);
    return res.status(500).json({ message: 'Unable to process the password reset request' });
  }
  if (!user) return res.json(passwordResetResponse);

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

  try {
    await user.save();
  } catch (error) {
    console.error('Failed to create a password reset token:', error);
    return res.status(500).json({ message: 'Unable to process the password reset request' });
  }

  try {
    const resetUrl = new URL('/index.html', process.env.CLIENT_URL || 'http://localhost:5173');
    resetUrl.searchParams.set('resetToken', resetToken);
    await sendPasswordResetEmail(transporter, user, resetUrl.toString());
    return res.json(passwordResetResponse);
  } catch (error) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    try {
      await user.save();
    } catch (cleanupError) {
      console.error('Failed to clear an unsent password reset token:', cleanupError);
    }
    console.error('Password reset email delivery failed:', error);
    return res.status(503).json({ message: 'Unable to send the reset email. Try again later.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ message: 'Invalid or expired reset link' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset link' });
    }

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({ message: 'Your password has been reset. You can now log in.' });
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
