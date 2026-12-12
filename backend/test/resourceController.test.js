const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const Resource = require('../models/Resource');
const Course = require('../models/Course');
const resourceController = require('../controllers/resourceController');

const originalFindById = Resource.findById;
const originalCourseFindById = Course.findById;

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
  Resource.findById = originalFindById;
  Course.findById = originalCourseFindById;
});

test('resource owners can edit metadata and edits return to review', async () => {
  const resource = {
    _id: 'resource-id',
    uploadedBy: { toString: () => 'owner-id' },
    title: 'Old title',
    description: 'Old description',
    course: 'old-course-id',
    category: 'other',
    status: 'approved',
    save: async () => {},
    populate: async () => resource,
  };
  Resource.findById = async () => resource;
  Course.findById = async () => ({ _id: 'new-course-id' });
  const res = makeResponse();

  await resourceController.updateResource(
    {
      params: { id: 'resource-id' },
      user: { _id: 'owner-id', role: 'student' },
      body: {
        title: 'Updated title',
        description: 'Updated description',
        course: 'new-course-id',
        category: 'notes',
      },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(resource.title, 'Updated title');
  assert.equal(resource.course, 'new-course-id');
  assert.equal(resource.status, 'pending');
});

test('users cannot edit another user’s resource', async () => {
  const resource = {
    _id: 'resource-id',
    uploadedBy: { toString: () => 'owner-id' },
  };
  Resource.findById = async () => resource;
  const res = makeResponse();

  await resourceController.updateResource(
    {
      params: { id: 'resource-id' },
      user: { _id: 'different-user-id', role: 'student' },
      body: { title: 'Unauthorized change' },
    },
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(resource.title, undefined);
});
