const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { afterEach, test } = require('node:test');
const User = require('../models/User');
const authController = require('../controllers/authController');

const originalFindOne = User.findOne;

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

afterEach(() => {
  User.findOne = originalFindOne;
});

test('password reset accepts an unexpired token once and updates the password', async () => {
  const token = 'a'.repeat(64);
  const user = {
    password: '',
    passwordResetTokenHash: crypto.createHash('sha256').update(token).digest('hex'),
    passwordResetExpires: new Date(Date.now() + 60_000),
    save: async () => {},
  };
  let query;
  User.findOne = (filter) => {
    query = filter;
    return { select: async () => user };
  };
  const res = makeResponse();

  await authController.resetPassword(
    { body: { token, password: 'new-password' } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(user.password, 'new-password');
  assert.equal(user.passwordResetTokenHash, undefined);
  assert.equal(user.passwordResetExpires, undefined);
  assert.equal(query.passwordResetTokenHash, crypto.createHash('sha256').update(token).digest('hex'));
});

test('password reset rejects malformed tokens without querying users', async () => {
  let queried = false;
  User.findOne = () => {
    queried = true;
    throw new Error('Should not query invalid tokens');
  };
  const res = makeResponse();

  await authController.resetPassword(
    { body: { token: 'invalid', password: 'new-password' } },
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(queried, false);
});
