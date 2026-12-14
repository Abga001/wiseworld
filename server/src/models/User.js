const mongoose = require('mongoose');

const FIELDS = ['computing', 'engineering', 'science', 'healthcare'];
const RIGHT_TO_WORK = ['citizen', 'settled', 'graduate_visa', 'needs_sponsorship', 'prefer_not_to_say'];

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    emailVerified: { type: Boolean, default: false },

    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    surname: { type: String, required: true, trim: true, maxlength: 60 },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatarUrl: String,
    headline: { type: String, maxlength: 120 },
    bio: { type: String, maxlength: 1000 },

    field: { type: String, enum: FIELDS },
    specialism: { type: String, maxlength: 80 },
    degree: { type: String, maxlength: 120 },
    institution: { type: String, maxlength: 120 },
    gradYear: { type: Number, min: 1950, max: 2100 }, // expected year for current students
    skills: { type: [String], default: [] },
    city: { type: String, maxlength: 80 },
    country: { type: String, maxlength: 80 },
    openToRemote: { type: Boolean, default: true },
    rightToWork: { type: String, enum: RIGHT_TO_WORK }, // private: never in public profiles

    dmPolicy: { type: String, enum: ['everyone', 'followers', 'nobody'], default: 'followers' },
    role: { type: String, enum: ['member', 'admin'], default: 'member' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },

    followerCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    onboardedAt: Date,
    lastActiveAt: Date,

    // Auth internals. Tokens are stored hashed; tokenVersion logs out old sessions.
    emailVerifyTokenHash: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const PRIVATE_FIELDS = [
  'passwordHash',
  'emailVerifyTokenHash',
  'emailVerifyExpires',
  'passwordResetTokenHash',
  'passwordResetExpires',
  'tokenVersion',
  '__v',
];

/** The signed-in user's own view of their account. */
userSchema.methods.toSelf = function toSelf() {
  const obj = this.toObject();
  PRIVATE_FIELDS.forEach((key) => delete obj[key]);
  return obj;
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
module.exports.FIELDS = FIELDS;
module.exports.RIGHT_TO_WORK = RIGHT_TO_WORK;
