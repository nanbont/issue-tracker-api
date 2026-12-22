const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const createApp = require('../src/app');
const { connectDb, disconnectDb } = require('../src/config/db');
const { User } = require('../src/models');

const PASSWORD = 'Password123';
let app;


async function setupDb() {
  await connectDb();
  const allModels = Object.values(mongoose.models);
  await Promise.all(allModels.map((model) => model.init()));
  await mongoose.connection.dropDatabase();
  await Promise.all(allModels.map((model) => model.createIndexes())); 
  app = createApp();
  return app;
}


async function resetDb() {
  const collections = await mongoose.connection.db.collections();
  const deletions = [];
  for (const collection of collections) {
    deletions.push(collection.deleteMany({}));
  }
  await Promise.all(deletions);
}


function teardownDb() {
  return disconnectDb();
}


function api() {
  return request(app);
}


async function createUser(role = 'member', name = role, email = `${name.toLowerCase().replace(/\s+/g, '.')}@test.com`) {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const user = await User.create({ name, email, role, passwordHash });
  const res = await api().post('/api/auth/login').send({ email, password: PASSWORD });
  return { user, token: res.body.token, auth: { Authorization: `Bearer ${res.body.token}` } };
}


async function scenario() {
  const admin = await createUser('admin', 'Admin');
  const manager = await createUser('project_manager', 'Manager');
  const member = await createUser('member', 'Member');
  const member2 = await createUser('member', 'Member Two');
  const outsider = await createUser('member', 'Outsider');
  
  const projectRes = await api().post('/api/projects').set(manager.auth).send({ name: 'Customer Portal', key: 'PORTAL' });
  const project = projectRes.body.data;
  await api().post(`/api/projects/${project._id}/members`).set(manager.auth).send({ userId: String(member.user._id) });
  await api().post(`/api/projects/${project._id}/members`).set(manager.auth).send({ userId: String(member2.user._id) });
  return { admin, manager, member, member2, outsider, project };
}

module.exports = { setupDb, resetDb, teardownDb, api, createUser, scenario, PASSWORD };