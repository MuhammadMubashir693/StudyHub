const nodemailer = require('nodemailer');

const createSmtpTransport = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || !Number.isInteger(port) || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM) {
    const error = new Error('SMTP is not fully configured');
    error.code = 'SMTP_NOT_CONFIGURED';
    throw error;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
};

const sendPasswordResetEmail = (transporter, user, resetUrl) =>
  transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: user.email,
    subject: 'Reset your StudyHub password',
    text: [
      `Hello ${user.name},`,
      '',
      'Use the link below to reset your StudyHub password. It expires in 15 minutes and can only be used once.',
      '',
      resetUrl,
      '',
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
  });

const sendContactEmail = (transporter, { name, email, subject, message }) =>
  transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: process.env.CONTACT_TO || 'mubashirwork693@gmail.com',
    replyTo: email,
    subject: `StudyHub contact: ${subject.replace(/[\r\n]/g, ' ')}`,
    text: [
      `From: ${name}`,
      `Email: ${email}`,
      '',
      message,
    ].join('\n'),
  });

module.exports = { createSmtpTransport, sendPasswordResetEmail, sendContactEmail };
