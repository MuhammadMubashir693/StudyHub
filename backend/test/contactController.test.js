const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const ContactMessage = require('../models/ContactMessage');
const emailService = require('../utils/emailService');
const contactController = require('../controllers/contactController');

const originalCreate = ContactMessage.create;
const originalCreateTransport = emailService.createSmtpTransport;
const originalSendContactEmail = emailService.sendContactEmail;
let createdMessage;
let deliveredMessage;

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

beforeEach(() => {
  createdMessage = null;
  deliveredMessage = null;
  ContactMessage.create = async (message) => {
    createdMessage = {
      ...message,
      _id: 'message-id',
      save: async () => {},
    };
    return createdMessage;
  };
  emailService.createSmtpTransport = () => ({});
  emailService.sendContactEmail = async (transporter, message) => {
    deliveredMessage = message;
  };
});

afterEach(() => {
  ContactMessage.create = originalCreate;
  emailService.createSmtpTransport = originalCreateTransport;
  emailService.sendContactEmail = originalSendContactEmail;
});

test('guests can send contact messages using the email they provide', async () => {
  const res = makeResponse();
  await contactController.createContactMessage(
    {
      body: {
        name: 'Guest Student',
        email: 'guest@example.com',
        subject: 'Question',
        message: 'Please contact me.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(createdMessage.email, 'guest@example.com');
  assert.equal(createdMessage.user, null);
  assert.equal(deliveredMessage.email, 'guest@example.com');
  assert.equal(createdMessage.emailDeliveryStatus, 'sent');
});

test('signed-in users use their account email instead of a submitted email', async () => {
  const res = makeResponse();
  await contactController.createContactMessage(
    {
      user: { _id: 'user-id', name: 'Account Student', email: 'account@example.com' },
      body: {
        email: 'spoofed@example.com',
        subject: 'Question',
        message: 'Please contact me.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(createdMessage.email, 'account@example.com');
  assert.equal(createdMessage.name, 'Account Student');
  assert.equal(createdMessage.user, 'user-id');
  assert.equal(deliveredMessage.email, 'account@example.com');
});

test('guests must provide a valid email address', async () => {
  const res = makeResponse();
  await contactController.createContactMessage(
    {
      body: {
        name: 'Guest Student',
        email: 'not-an-email',
        subject: 'Question',
        message: 'Please contact me.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(createdMessage, null);
});

test('contact submissions remain stored and report failed delivery', async () => {
  emailService.sendContactEmail = async () => {
    throw new Error('SMTP unavailable');
  };
  const res = makeResponse();

  await contactController.createContactMessage(
    {
      body: {
        name: 'Guest Student',
        email: 'guest@example.com',
        subject: 'Question',
        message: 'Please contact me.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 502);
  assert.equal(createdMessage.emailDeliveryStatus, 'failed');
  assert.equal(res.body.contactMessageId, 'message-id');
});
