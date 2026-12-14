// The starter dates must pass the same checks as dates added by an admin.
process.env.NODE_ENV = 'test';

const CalendarEntry = require('../src/models/CalendarEntry');
const { entrySchema } = require('../src/services/calendar');
const seed = require('../src/data/calendarSeed');

test('every starter entry is valid and has a unique key', async () => {
  const keys = new Set();
  for (const entry of seed) {
    const { checkedAt, ...input } = entry;
    const parsed = entrySchema.safeParse(input);
    if (!parsed.success) throw new Error(`${entry.key}: ${parsed.error.issues[0].message}`);
    await expect(new CalendarEntry(entry).validate()).resolves.toBeUndefined();
    expect(checkedAt).toBeInstanceOf(Date);
    expect(keys.has(entry.key)).toBe(false);
    keys.add(entry.key);
  }
  expect(seed.length).toBeGreaterThanOrEqual(10);
});

test('there are internship, placement and healthcare dates to start with', () => {
  const types = new Set(seed.map((e) => e.type));
  ['internship', 'placement', 'scheme', 'training_post', 'research_placement'].forEach((t) => expect(types.has(t)).toBe(true));
});
