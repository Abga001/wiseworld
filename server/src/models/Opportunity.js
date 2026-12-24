const mongoose = require('mongoose');

const TYPES = ['work_experience', 'internship', 'placement', 'scheme', 'job', 'apprenticeship', 'volunteering'];
const FIELDS = ['computing', 'engineering', 'science', 'healthcare'];
// 'wiseworld' = posted by an admin through the dashboard.
const SOURCES = ['nhs', 'reed', 'adzuna', 'employer', 'wiseworld'];

const opportunitySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    type: { type: String, enum: TYPES, default: 'job' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    field: { type: String, enum: FIELDS },
    employerName: { type: String, trim: true, maxlength: 200 },
    employerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employer' }, // for employer-posted listings later
    summary: { type: String, maxlength: 2000 }, // short plain-text summary; full advert stays on the source site

    location: {
      display: String, // "Leeds, West Yorkshire"
      postcode: String,
      point: {
        type: { type: String, enum: ['Point'] },
        coordinates: { type: [Number], default: undefined }, // [lng, lat]
      },
    },
    workMode: { type: String, enum: ['onsite', 'hybrid', 'remote', null], default: null },

    salary: {
      text: String, // as advertised, e.g. "£31,049 to £37,796 a year"
      min: Number,
      max: Number,
      currency: { type: String, default: 'GBP' },
      period: { type: String, enum: ['year', 'hour', 'day', null], default: null },
      isEstimate: { type: Boolean, default: false },
    },
    contractType: String, // permanent, fixed-term, contract...
    hours: String, // full time, part time

    entryLevel: { type: Boolean, default: false },
    // true = advert mentions sponsorship is available, false = says it isn't, null = not mentioned
    visaSponsorship: { type: Boolean, default: null },

    postedAt: Date,
    closingDate: Date,
    applyUrl: { type: String, required: true },

    source: {
      name: { type: String, enum: SOURCES, required: true },
      externalId: String,
      attribution: String, // "NHS Jobs", "Reed", "Jobs by Adzuna"
      category: String,
    },

    dedupeKey: String, // normalised title + employer, to spot the same advert on two job boards
    status: { type: String, enum: ['live', 'closed', 'removed'], default: 'live' },
    // Set when an admin edits or hides an imported listing: imports then leave its
    // details and status alone, so the change isn't overwritten by the next run.
    adminLocked: { type: Boolean, default: false },
    adminEditedAt: Date,
    lastSeenAt: Date,
    saveCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

opportunitySchema.index({ 'source.name': 1, 'source.externalId': 1 }, { unique: true, sparse: true });
opportunitySchema.index({ status: 1, postedAt: -1 });
opportunitySchema.index({ dedupeKey: 1, status: 1 });
opportunitySchema.index({ status: 1, type: 1, field: 1, postedAt: -1 });
opportunitySchema.index({ status: 1, closingDate: 1 });
opportunitySchema.index({ 'location.point': '2dsphere' }, { sparse: true });
opportunitySchema.index(
  { title: 'text', employerName: 'text', summary: 'text', 'location.display': 'text' },
  { weights: { title: 10, employerName: 5, 'location.display': 3, summary: 1 }, name: 'opportunity_text' }
);

/** Public view of a listing. */
opportunitySchema.methods.toPublic = function toPublic() {
  const o = this.toObject();
  return {
    id: String(o._id),
    slug: o.slug,
    type: o.type,
    title: o.title,
    field: o.field,
    employerName: o.employerName,
    summary: o.summary,
    location: o.location ? { display: o.location.display, postcode: o.location.postcode } : undefined,
    workMode: o.workMode,
    salary: o.salary,
    contractType: o.contractType,
    hours: o.hours,
    entryLevel: o.entryLevel,
    visaSponsorship: o.visaSponsorship,
    postedAt: o.postedAt,
    closingDate: o.closingDate,
    applyUrl: o.applyUrl,
    source: { name: o.source?.name, attribution: o.source?.attribution },
    status: o.status,
  };
};

/** Dashboard view: the public fields plus what an admin needs to manage the listing. */
opportunitySchema.methods.toAdmin = function toAdmin() {
  const o = this.toObject();
  return {
    ...this.toPublic(),
    source: o.source,
    adminLocked: Boolean(o.adminLocked),
    adminEditedAt: o.adminEditedAt,
    viewCount: o.viewCount || 0,
    saveCount: o.saveCount || 0,
    lastSeenAt: o.lastSeenAt,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
};

module.exports = mongoose.models.Opportunity || mongoose.model('Opportunity', opportunitySchema);
module.exports.TYPES = TYPES;
module.exports.FIELDS = FIELDS;
module.exports.SOURCES = SOURCES;
