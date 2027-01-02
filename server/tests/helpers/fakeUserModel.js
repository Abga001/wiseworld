// A small in-memory stand-in for the Mongoose User model, so the auth flow can be
// tested without a database. auth.mongo.test.js runs the same tests on real MongoDB.
const crypto = require('crypto');

const FIELDS = ['computing', 'engineering', 'science', 'healthcare'];
const RIGHT_TO_WORK = ['citizen', 'settled', 'graduate_visa', 'needs_sponsorship', 'prefer_not_to_say'];
const PRIVATE = [
  'passwordHash',
  'emailVerifyTokenHash',
  'emailVerifyExpires',
  'passwordResetTokenHash',
  'passwordResetExpires',
  'tokenVersion',
];

const store = new Map();

function matches(doc, query) {
  return Object.entries(query).every(([key, cond]) => {
    const value = doc[key];
    if (cond && typeof cond === 'object' && '$gt' in cond) return value != null && value > cond.$gt;
    return value === cond;
  });
}

function query(result) {
  const p = Promise.resolve(result);
  p.select = () => p;
  return p;
}

class FakeUser {
  constructor(data) {
    Object.assign(
      this,
      {
        emailVerified: false,
        role: 'member',
        status: 'active',
        tokenVersion: 0,
        skills: [],
        dmPolicy: 'followers',
      },
      data
    );
    if (this.email) this.email = String(this.email).toLowerCase();
  }

  async save() {
    if (!this._id) {
      const clash = [...store.values()].find((u) => u.email === this.email || u.username === this.username);
      if (clash) {
        const err = new Error('duplicate key');
        err.code = 11000;
        throw err;
      }
      this._id = crypto.randomBytes(12).toString('hex');
      this.createdAt = new Date();
    }
    this.updatedAt = new Date();
    store.set(this._id, this);
    return this;
  }

  toObject() {
    return JSON.parse(JSON.stringify({ ...this }));
  }

  toSelf() {
    const obj = this.toObject();
    PRIVATE.forEach((k) => delete obj[k]);
    return obj;
  }

  static findOne(q) {
    return query([...store.values()].find((u) => matches(u, q)) || null);
  }

  static findById(id) {
    return query(store.get(String(id)) || null);
  }

  static async exists(q) {
    return [...store.values()].some((u) => matches(u, q)) ? { _id: 'x' } : null;
  }

  static async create(data) {
    return new FakeUser(data).save();
  }

  static async countDocuments(q = {}) {
    return [...store.values()].filter((u) => matches(u, q)).length;
  }

  static find(q = {}) {
    let rows = [...store.values()].filter((u) => matches(u, q));
    const chain = {
      sort(spec) {
        const [[key, dir]] = Object.entries(spec);
        rows = rows.sort((a, b) => (a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0));
        return chain;
      },
      lean: () => Promise.resolve(rows),
      then: (ok, bad) => Promise.resolve(rows).then(ok, bad),
    };
    return chain;
  }

  static async deleteMany() {
    store.clear();
  }
}

FakeUser.FIELDS = FIELDS;
FakeUser.RIGHT_TO_WORK = RIGHT_TO_WORK;

module.exports = FakeUser;
