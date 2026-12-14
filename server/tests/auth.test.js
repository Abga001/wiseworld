// Auth flow against an in-memory stand-in for MongoDB (no database needed).
jest.mock('../src/models/User', () => require('./helpers/fakeUserModel'));

process.env.NODE_ENV = 'test';
const { createApp } = require('../src/app');
const FakeUser = require('./helpers/fakeUserModel');
const { runAuthTests } = require('./helpers/authFlow');

const app = createApp();

describe('auth (in-memory)', () => {
  runAuthTests({ getApp: () => app, resetDb: () => FakeUser.deleteMany() });
});
