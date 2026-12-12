const ContactMessage = require('../models/ContactMessage');
const { isValidEmail, validateRequiredString } = require('../utils/validators');

exports.createContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    const senderName = req.user ? req.user.name : name;
    const senderEmail = req.user ? req.user.email : email;

    if (!validateRequiredString(senderName, 2) || senderName.trim().length > 100) {
      return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
    }
    if (!isValidEmail(senderEmail) || senderEmail.trim().length > 254) {
      return res.status(400).json({ message: 'A valid email address is required' });
    }
    if (!validateRequiredString(subject) || subject.trim().length > 160) {
      return res.status(400).json({ message: 'Subject must be between 1 and 160 characters' });
    }
    if (!validateRequiredString(message) || message.trim().length > 5000) {
      return res.status(400).json({ message: 'Message must be between 1 and 5000 characters' });
    }

    const contactMessage = await ContactMessage.create({
      user: req.user?._id || null,
      name: senderName.trim(),
      email: senderEmail.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    });
    return res.status(201).json({
      message: 'Your message has been received',
      contactMessageId: contactMessage._id,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
