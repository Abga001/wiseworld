const mongoose = require('mongoose');

// Programmes with yearly application windows: internships, placements, graduate
// schemes, NHS training posts and research placements.
const CALENDAR_TYPES = ['internship', 'spring_week', 'placement', 'scheme', 'training_post', 'research_placement'];
const FIELDS = ['computing', 'engineering', 'science', 'healthcare'];

// Dates are stored as text: 'YYYY-MM-DD' for a known day, or 'YYYY-MM' when only
// the month is known (for example "usually opens in January"). Text dates avoid
// time-zone slips, sort correctly and are what calendar files need anyway.
const DAY_OR_MONTH = /^\d{4}-\d{2}(-\d{2})?$/;

const keyDateSchema = new mongoose.Schema(
  {
    on: { type: String, required: true, match: DAY_OR_MONTH },
    label: { type: String, required: true, trim: true, maxlength: 120 },
  },
  { _id: false }
);

const calendarEntrySchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    organisation: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: CALENDAR_TYPES, required: true },
    fields: { type: [{ type: String, enum: FIELDS }], default: [] },
    summary: { type: String, trim: true, maxlength: 600, default: '' },
    opensOn: { type: String, match: DAY_OR_MONTH },
    closesOn: { type: String, match: DAY_OR_MONTH },
    closesTime: { type: String, match: /^\d{2}:\d{2}$/ }, // UK time
    keyDates: { type: [keyDateSchema], default: [] },
    rolling: { type: Boolean, default: false }, // reviewed as they arrive; may close early
    expected: { type: Boolean, default: false }, // dates estimated from last year's timetable
    startsLabel: { type: String, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
    checkedAt: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

calendarEntrySchema.index({ type: 1, closesOn: 1 });

calendarEntrySchema.methods.toPublic = function toPublic() {
  return {
    id: String(this._id),
    key: this.key,
    title: this.title,
    organisation: this.organisation,
    type: this.type,
    fields: this.fields || [],
    summary: this.summary || '',
    opensOn: this.opensOn || null,
    closesOn: this.closesOn || null,
    closesTime: this.closesTime || null,
    keyDates: (this.keyDates || []).map((k) => ({ on: k.on, label: k.label })),
    rolling: Boolean(this.rolling),
    expected: Boolean(this.expected),
    startsLabel: this.startsLabel || null,
    url: this.url,
    status: this.status,
    checkedAt: this.checkedAt || null,
  };
};

const CalendarEntry = mongoose.models.CalendarEntry || mongoose.model('CalendarEntry', calendarEntrySchema);
module.exports = CalendarEntry;
module.exports.CALENDAR_TYPES = CALENDAR_TYPES;
module.exports.FIELDS = FIELDS;
module.exports.DAY_OR_MONTH = DAY_OR_MONTH;
