// Squad Up: the parts that are safe to edit. Words, links and how hard it is.

export const CONFIG = {
  playPath: '/play/squad-up',
  maxCrew: 150,
  rows: 9            // things you meet before each boss
};
// crew: how many you start with. tough: health of everything. many: how many ghosts. speed: how fast it all comes.
export const LEVELS = {
  gentle: { name: 'Gentle', crew: 9, tough: .72, many: .75, speed: .88 },
  normal: { name: 'Normal', crew: 7, tough: 1, many: 1, speed: 1 },
  hard: { name: 'Hard', crew: 6, tough: 1.3, many: 1.2, speed: 1.12 }
};
// health and numbers for stages 1 to 5
export const FOES = { ghost: [1, 2.6, 5.5, 9.5, 16], ghosts: [5, 10, 15, 20, 26], big: [14, 50, 115, 210, 350], cab: [11, 38, 85, 150, 240], boss: [80, 280, 640, 1200, 2100] };
// ---------- words ----------
export const STAGES = [
  { name: 'Application', beaten: 'Application read!' }, { name: 'Phone call', beaten: 'They called back!' },
  { name: 'Assessment day', beaten: 'Assessment passed!' }, { name: 'Interview', beaten: 'Great interview!' }, { name: 'Final interview', beaten: 'You got the offer!' }
];
export const GOOD = ['Referral', 'Mentor', 'Practice', 'Good night’s sleep', 'Encouragement', 'Feedback'];
export const TIMES = ['Teamwork', 'New contact', 'Work experience'];
export const BAD = ['Ghosted', 'Self-doubt', 'Typos', 'Put it off', 'Going it alone', 'Late again'];
export const QUESTIONS = ['Why do you want this job?', 'What’s your biggest weakness?', 'Where will you be in five years?', 'Why should we pick you?', 'Tell me about a mistake.'];
export const GUIDE = {
  cv: { url: '/guides/cv-writing', link: 'Read the CV guide' }, talk: { url: '/guides/interview-presentation', link: 'See how' },
  letters: { url: '/guides/applications-and-cover-letters', link: 'Read the guide' }, interview: { url: '/guides/interview-preparation', link: 'Get ready' }
};
// skills: names on the good gates. ask: the last boss's question.
export const FIELDS = {
  tech: { name: 'Tech', jobs: '/opportunities?field=computing&sort=closing', button: 'See tech jobs closing soon', ask: 'So, how would you fix it?',
    skills: ['Python', 'SQL', 'Testing', 'Debugging', 'Cloud', 'Design', 'Data', 'Git'],
    tips: [{ text: 'Link to something you built, however small.', ...GUIDE.cv }, { text: 'Practise explaining your code out loud.', ...GUIDE.interview }] },
  med: { name: 'Medicine', jobs: '/opportunities?field=healthcare&sort=closing', button: 'See health jobs closing soon', ask: 'How do you stay calm?',
    skills: ['First aid', 'Listening', 'Compassion', 'Anatomy', 'Lab work', 'Night shifts', 'Patient care', 'Teamwork'],
    tips: [{ text: 'NHS jobs score your supporting statement point by point.', ...GUIDE.letters }, { text: 'Caring for family counts as experience.', ...GUIDE.cv }] },
  eng: { name: 'Engineering', jobs: '/opportunities?field=engineering&sort=closing', button: 'See engineering jobs closing soon', ask: 'What would you build?',
    skills: ['CAD', 'Maths', 'Welding', 'Circuits', 'Surveying', 'Materials', 'Planning', 'Testing'],
    tips: [{ text: 'Bring a drawing or photo of something you made.', ...GUIDE.talk }, { text: 'Put numbers on it: size, cost, time saved.', ...GUIDE.cv }] },
  biz: { name: 'Business', jobs: '/opportunities?q=business&sort=closing', button: 'See business jobs closing soon', ask: 'Sell me this pen.',
    skills: ['Excel', 'Budgeting', 'Negotiating', 'Sales', 'Marketing', 'Presenting', 'Leadership', 'Writing'],
    tips: [{ text: 'A short presentation makes you hard to forget.', ...GUIDE.talk }, { text: 'Shop and bar work shows you can handle customers.', ...GUIDE.cv }] },
  special: { name: 'Special', jobs: '/calendar', button: 'See what’s closing soon', ask: 'Are you ready to start?',
    skills: ['Courage', 'Curiosity', 'Patience', 'Driving', 'Fresh start', 'Teamwork', 'Python', 'First aid'],
    tips: [{ text: 'Not sure which field? Try all five.', ...GUIDE.interview }, { text: 'Changing career? Start before you’re ready.', ...GUIDE.cv }] }
};
export const ITEMS = { cv: 'Better CV', fast: 'Quick replies', coffee: 'Coffee rush', crew: 'New friends' };
export const LOST = { ghost: 'Ghosted. Nobody replied.', big: 'Flattened by an auto-reply.', cab: 'Buried in paperwork.', gate: 'You talked yourselves out of it.', bomb: 'Caught out by a tricky question.', boss: 'They had just one more question.' };
