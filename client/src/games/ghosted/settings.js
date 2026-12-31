// Ghosted: the parts that are safe to edit. Words, links and how hard it is.

export const CONFIG = {
  playPath: '/play/ghosted',
  gravity: 900, jump: 322, bounce: 215, punch: .18,     // how the player feels
  speed: 84, speedPerStage: 8,                          // running speed, and how much each floor adds
  length: 2300, lengthPerStage: 180                     // how long each floor is
};
export const LEVELS = {
  gentle: { name: 'Gentle', lives: 5, speed: .88, boss: .7, busy: .8 },
  normal: { name: 'Normal', lives: 3, speed: 1, boss: 1, busy: 1 },
  hard: { name: 'Hard', lives: 3, speed: 1.2, boss: 1.35, busy: 1.25 }
};
// ---------- words ----------
export const STAGES = [
  { name: 'Reception', boss: 'Thank you for your interest…' }, { name: 'Open plan', boss: 'Due to high volumes…' }, { name: 'Meeting rooms', boss: 'Hiring is on pause…' },
  { name: 'The archive', boss: 'We’ll keep you on file…' }, { name: 'The top floor', boss: 'Unfortunately…' }
];
export const LINES = ['We’ll be in touch!', 'Seen 3 weeks ago', 'Role on hold', 'No reply needed', 'Dear applicant', 'Watch this space', 'Out of office', 'Position filled', 'Hi [NAME]', 'Soon!', 'Any day now', 'Keep trying!', 'Read 09:41', 'Who?'];
export const GUIDE = {
  cv: { url: '/guides/cv-writing', link: 'Read the CV guide' }, talk: { url: '/guides/interview-presentation', link: 'See how' },
  letters: { url: '/guides/applications-and-cover-letters', link: 'Read the guide' }, interview: { url: '/guides/interview-preparation', link: 'Get ready' }
};
export const FIELDS = {
  tech: { name: 'Tech', jobs: '/opportunities?field=computing&sort=closing', button: 'See tech jobs closing soon', lines: ['Just one more test', 'Error 404', '10 years of a 5-year-old app'],
    tips: [{ text: 'No reply after two weeks? One short, polite email is fine.', ...GUIDE.letters }, { text: 'Link to something you built, however small.', ...GUIDE.cv }] },
  med: { name: 'Medicine', jobs: '/opportunities?field=healthcare&sort=closing', button: 'See health jobs closing soon', lines: ['The list is long', 'Please hold', 'Next patient!'],
    tips: [{ text: 'No reply after two weeks? One short, polite email is fine.', ...GUIDE.letters }, { text: 'Caring for family counts as experience.', ...GUIDE.cv }] },
  eng: { name: 'Engineering', jobs: '/opportunities?field=engineering&sort=closing', button: 'See engineering jobs closing soon', lines: ['Under construction', 'Delayed', 'Awaiting parts'],
    tips: [{ text: 'No reply after two weeks? One short, polite email is fine.', ...GUIDE.letters }, { text: 'Put numbers on it: size, cost, time saved.', ...GUIDE.cv }] },
  biz: { name: 'Business', jobs: '/opportunities?q=business&sort=closing', button: 'See business jobs closing soon', lines: ['Let’s circle back', 'Per my last email', 'Restructuring!'],
    tips: [{ text: 'No reply after two weeks? One short, polite email is fine.', ...GUIDE.letters }, { text: 'A short presentation makes you hard to forget.', ...GUIDE.talk }] },
  special: { name: 'Special', jobs: '/calendar', button: 'See what’s closing soon', lines: ['Not quite a fit', 'New number, who dis', 'Boo.'],
    tips: [{ text: 'No reply after two weeks? One short, polite email is fine.', ...GUIDE.letters }, { text: 'Silence is about their inbox, not about you.', ...GUIDE.interview }] }
};
export const LOST = { ghost: 'Ghosted. Again.', cab: 'You ran into the paperwork.', gap: 'You fell down the lift shaft.', bubble: 'Flattened by a stock reply.', boss: 'The auto-reply got you.' };
