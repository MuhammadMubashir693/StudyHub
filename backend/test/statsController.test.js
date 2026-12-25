const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const User = require('../models/User');
const Course = require('../models/Course');
const Resource = require('../models/Resource');
const statsController = require('../controllers/statsController');

const originalUserCountDocuments = User.countDocuments;
const originalCourseCountDocuments = Course.countDocuments;
const originalResourceCountDocuments = Resource.countDocuments;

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
  User.countDocuments = originalUserCountDocuments;
  Course.countDocuments = originalCourseCountDocuments;
  Resource.countDocuments = originalResourceCountDocuments;
});

test('public stats return live account, course, and approved resource counts', async () => {
  User.countDocuments = async () => 12;
  Course.countDocuments = async () => 4;
  Resource.countDocuments = async (filter) => {
    assert.deepEqual(filter, { status: 'approved' });
    return 7;
  };
  const res = makeResponse();

  await statsController.getPublicStats({}, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    stats: { accounts: 12, courses: 4, resources: 7 },
  });
});
