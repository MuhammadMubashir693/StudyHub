const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const AdminLog = require('../models/AdminLog');
const Rating = require('../models/Rating');
const Resource = require('../models/Resource');
const User = require('../models/User');
const adminController = require('../controllers/adminController');

const originalUserFindById = User.findById;
const originalUserCountDocuments = User.countDocuments;
const originalResourceFind = Resource.find;
const originalResourceDeleteMany = Resource.deleteMany;
const originalRatingDeleteMany = Rating.deleteMany;
const originalAdminLogCreate = AdminLog.create;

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
  User.findById = originalUserFindById;
  User.countDocuments = originalUserCountDocuments;
  Resource.find = originalResourceFind;
  Resource.deleteMany = originalResourceDeleteMany;
  Rating.deleteMany = originalRatingDeleteMany;
  AdminLog.create = originalAdminLogCreate;
});

test('admins can update account name, email, and role', async () => {
  const user = {
    _id: 'target-user',
    name: 'Old name',
    email: 'old@example.com',
    role: 'student',
    save: async () => {},
  };
  User.findById = async () => user;
  AdminLog.create = async () => {};
  const res = makeResponse();

  await adminController.updateUser(
    {
      params: { id: 'target-user' },
      user: { _id: 'admin-user' },
      body: {
        name: 'Updated name',
        email: 'UPDATED@example.com',
        role: 'admin',
      },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(user.name, 'Updated name');
  assert.equal(user.email, 'updated@example.com');
  assert.equal(user.role, 'admin');
  assert.equal(res.body.user.password, undefined);
});

test('admins cannot demote themselves or remove the last admin', async () => {
  const adminUser = {
    _id: 'admin-user',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    save: async () => {},
  };
  User.findById = async () => adminUser;
  const selfResponse = makeResponse();

  await adminController.updateUserRole(
    {
      params: { id: 'admin-user' },
      user: { _id: 'admin-user' },
      body: { role: 'student' },
    },
    selfResponse
  );

  assert.equal(selfResponse.statusCode, 400);
  assert.equal(adminUser.role, 'admin');

  User.findById = async () => ({ ...adminUser, _id: 'other-admin' });
  User.countDocuments = async () => 1;
  const lastAdminResponse = makeResponse();

  await adminController.updateUserRole(
    {
      params: { id: 'other-admin' },
      user: { _id: 'admin-user' },
      body: { role: 'student' },
    },
    lastAdminResponse
  );

  assert.equal(lastAdminResponse.statusCode, 409);
});

test('admins cannot delete their own account', async () => {
  User.findById = async () => ({
    _id: 'admin-user',
    role: 'admin',
    deleteOne: async () => {},
  });
  const res = makeResponse();

  await adminController.deleteUser(
    { params: { id: 'admin-user' }, user: { _id: 'admin-user' } },
    res
  );

  assert.equal(res.statusCode, 400);
});

test('admins cannot delete the last admin account', async () => {
  User.findById = async () => ({
    _id: 'other-admin',
    role: 'admin',
    deleteOne: async () => {},
  });
  User.countDocuments = async () => 1;
  const res = makeResponse();

  await adminController.deleteUser(
    { params: { id: 'other-admin' }, user: { _id: 'admin-user' } },
    res
  );

  assert.equal(res.statusCode, 409);
});

test('admins can delete a student account and its resource records', async () => {
  let userDeleted = false;
  let resourcesDeleted = false;
  let ratingFilter;
  const user = {
    _id: 'student-user',
    email: 'student@example.com',
    role: 'student',
    deleteOne: async () => {
      userDeleted = true;
    },
  };
  User.findById = async () => user;
  Resource.find = async () => [{ _id: 'resource-id', storageProvider: 'local' }];
  Resource.deleteMany = async () => {
    resourcesDeleted = true;
  };
  Rating.deleteMany = async (filter) => {
    ratingFilter = filter;
  };
  AdminLog.create = async () => {};
  const res = makeResponse();

  await adminController.deleteUser(
    { params: { id: 'student-user' }, user: { _id: 'admin-user' } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(userDeleted, true);
  assert.equal(resourcesDeleted, true);
  assert.deepEqual(ratingFilter, {
    $or: [
      { resource: { $in: ['resource-id'] } },
      { user: 'student-user' },
    ],
  });
});
