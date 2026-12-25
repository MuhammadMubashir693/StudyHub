const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');
const Resource = require('../models/Resource');
const Course = require('../models/Course');
const Rating = require('../models/Rating');
const resourceController = require('../controllers/resourceController');

const originalFindById = Resource.findById;
const originalCountDocuments = Resource.countDocuments;
const originalAggregate = Resource.aggregate;
const originalPopulate = Resource.populate;
const originalCourseFindById = Course.findById;
const originalCourseFind = Course.find;
const originalRatingFindOneAndUpdate = Rating.findOneAndUpdate;
const originalRatingAggregate = Rating.aggregate;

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
  Resource.countDocuments = originalCountDocuments;
  Resource.aggregate = originalAggregate;
  Resource.populate = originalPopulate;
  Course.findById = originalCourseFindById;
  Course.find = originalCourseFind;
  Rating.findOneAndUpdate = originalRatingFindOneAndUpdate;
  Rating.aggregate = originalRatingAggregate;
});

test('resource listing paginates and orders by average rating', async () => {
  let pipeline;
  Resource.countDocuments = async () => 45;
  Resource.aggregate = async (aggregation) => {
    pipeline = aggregation;
    return [{ _id: 'resource-id', averageRating: 4.5, ratingCount: 2, myRating: 5 }];
  };
  Resource.populate = async (resources) => resources;
  const res = makeResponse();

  await resourceController.getResources(
    {
      query: { page: '2', limit: '20', sort: 'rating' },
      user: { _id: 'user-id' },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.pagination, { page: 2, limit: 20, total: 45, totalPages: 3 });
  assert.equal(res.body.resources[0].myRating, 5);
  assert.deepEqual(pipeline.find((stage) => stage.$sort)?.$sort, {
    averageRating: -1,
    ratingCount: -1,
    createdAt: -1,
  });
  assert.deepEqual(pipeline.find((stage) => stage.$skip)?.$skip, 20);
  assert.deepEqual(pipeline.find((stage) => stage.$limit)?.$limit, 20);
});

test('resource rating saves a user rating and returns the updated summary', async () => {
  const rating = { resource: 'resource-id', user: 'user-id', rating: 4 };
  Resource.findById = async () => ({ _id: 'resource-id' });
  Rating.findOneAndUpdate = async (filter, update, options) => {
    assert.deepEqual(filter, { resource: 'resource-id', user: 'user-id' });
    assert.deepEqual(update, { rating: 4 });
    assert.equal(options.upsert, true);
    assert.equal(options.returnDocument, 'after');
    return rating;
  };
  Rating.aggregate = async () => [{ average: 4, count: 1 }];
  const res = makeResponse();

  await resourceController.rateResource(
    { params: { id: 'resource-id' }, body: { rating: '4' }, user: { _id: 'user-id' } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { rating, summary: { average: 4, count: 1 } });
});

test('resource ratings must be whole stars from one through five', async () => {
  let lookupCalled = false;
  Resource.findById = async () => {
    lookupCalled = true;
    return { _id: 'resource-id' };
  };
  const res = makeResponse();

  await resourceController.rateResource(
    { params: { id: 'resource-id' }, body: { rating: 5.5 }, user: { _id: 'user-id' } },
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(lookupCalled, false);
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
