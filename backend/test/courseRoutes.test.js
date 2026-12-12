const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const { after, test } = require('node:test');
const User = require('../models/User');
const Course = require('../models/Course');
const courseRoutes = require('../routes/courseRoutes');

const originalFindById = User.findById;
const originalFindOne = Course.findOne;
const originalCreate = Course.create;
const originalJwtSecret = process.env.JWT_SECRET;
const app = express();
const server = app.listen(0);
const student = { _id: 'student-id', role: 'student' };
let createdCourse;

app.use(express.json());
app.use('/api/courses', courseRoutes);

User.findById = () => ({ select: async () => student });
Course.findOne = async () => null;
Course.create = async (data) => {
  createdCourse = data;
  return { ...data, _id: 'course-id' };
};
process.env.JWT_SECRET = 'course-route-test-secret';

after(async () => {
  User.findById = originalFindById;
  Course.findOne = originalFindOne;
  Course.create = originalCreate;
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

test('signed-in students can add courses while guests cannot', async () => {
  const token = jwt.sign({ id: student._id }, process.env.JWT_SECRET);
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/courses`;

  const guestResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Guest Course', code: 'GUEST101' }),
  });
  assert.equal(guestResponse.status, 401);

  const studentResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title: 'Student Course', code: 'student101' }),
  });
  const responseBody = await studentResponse.json();

  assert.equal(studentResponse.status, 201);
  assert.equal(responseBody.course.title, 'Student Course');
  assert.equal(createdCourse.code, 'student101');
});
