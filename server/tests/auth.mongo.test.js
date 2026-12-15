// The same auth tests against a real MongoDB. Runs when MONGO_TESTS=1
// (npm run test:mongo, and in GitHub Actions). Uses MONGO_TEST_URL if set,
// otherwise downloads a temporary MongoDB with mongodb-memory-server.
process.env.NODE_ENV = 'test';
const os = require('os');
const mongoose = require('mongoose');
const { runAuthTests } = require('./helpers/authFlow');

const enabled = process.env.MONGO_TESTS === '1';
const describeIf = enabled ? describe : describe.skip;

describeIf('auth (real MongoDB)', () => {
  let memoryServer;
  let app;

  beforeAll(async () => {
    let url = process.env.MONGO_TEST_URL;
    if (!url) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      url = memoryServer.getUri('wiseworld-test');
    }
    // Each test file uses its own database, so they never see each other's data.
    await mongoose.connect(url, { dbName: 'wiseworld-test', serverSelectionTimeoutMS: 10000,
      // Jest blocks the driver's own import('os'), which leaves the handshake empty.
      runtimeAdapters: { os } });
    const User = require('../src/models/User');
    await User.init(); // builds the unique indexes
    app = require('../src/app').createApp();
  }, 120000);

  afterAll(async () => {
    if (mongoose.connection.readyState !== 1) return;
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  });

  runAuthTests({
    getApp: () => app,
    resetDb: () => require('../src/models/User').deleteMany({}),
  });
});
