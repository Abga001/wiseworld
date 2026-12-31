// Paper Plane: the parts that are safe to edit. Words, links and how hard it is.

export const CONFIG = {
  playPath: '/play/paper-plane',
  gravity: 520, flap: 168, maxFall: 235,        // how the plane feels
  speed: 62, speedMax: 96, speedPerPoint: 1,    // how fast the city moves
  gap: 128, gapMin: 90, gapHardestAt: 45,       // space to fly through, and the score where it is tightest
  spacing: 128,                                 // distance between towers
  skillsForSave: 5,                             // skills needed for one free crash
}

// speed and gap are multiplied. moving: from this score, some gaps slide up and down.
export const LEVELS = {
  gentle: { name: 'Gentle', speed: 0.78, gap: 1.18, spacing: 1 },
  normal: { name: 'Normal', speed: 1, gap: 1, spacing: 1 },
  hard: { name: 'Hard', speed: 1.3, gap: 0.86, spacing: 1.12, moving: 3 },
}

// at: the score where your CV gets there
export const STAGES = [
  { at: 0, name: 'Sent' }, { at: 5, name: 'Opened' }, { at: 12, name: 'Shortlisted' },
  { at: 22, name: 'Interview' }, { at: 35, name: 'Final round' }, { at: 50, name: 'Offer' },
]

const GUIDE = {
  cv: { url: '/guides/cv-writing', link: 'Read the CV guide' },
  talk: { url: '/guides/interview-presentation', link: 'See how' },
  letters: { url: '/guides/applications-and-cover-letters', link: 'Read the guide' },
  interview: { url: '/guides/interview-preparation', link: 'Get ready' },
}

// top: hit what hangs down. bottom: hit what stands up. offer: shown at the last stage.
export const FIELDS = {
  tech: {
    name: 'Tech', jobs: '/opportunities?field=computing&sort=closing', button: 'See tech jobs closing soon', offer: 'Offer! Welcome to the team',
    skills: ['Python', 'SQL', 'Testing', 'Debugging', 'Cloud', 'Design', 'Cyber security', 'Data', 'Git', 'Teamwork', 'Problem solving', 'JavaScript'],
    top: 'Tangled in the cables. Try turning it off and on.', bottom: 'You hit a server rack. Error 404: plane not found.',
    tips: [{ text: 'Link to something you built, however small.', ...GUIDE.cv }, { text: 'Technical interview coming up? Practise out loud.', ...GUIDE.interview }],
  },
  med: {
    name: 'Medicine', jobs: '/opportunities?field=healthcare&sort=closing', button: 'See health jobs closing soon', offer: 'Offer! Welcome to the ward',
    skills: ['First aid', 'Listening', 'Compassion', 'Anatomy', 'Hand hygiene', 'Lab work', 'Teamwork', 'Note taking', 'Staying calm', 'Patient care', 'Lifting safely', 'Night shifts'],
    top: 'All wrapped up in bandages. At least it’s soft.', bottom: 'You hit the hospital. Handy, really.',
    tips: [{ text: 'NHS jobs score your supporting statement point by point.', ...GUIDE.letters }, { text: 'Caring for family counts as experience.', ...GUIDE.cv }],
  },
  eng: {
    name: 'Engineering', jobs: '/opportunities?field=engineering&sort=closing', button: 'See engineering jobs closing soon', offer: 'Offer! Grab your hard hat',
    skills: ['CAD', 'Maths', 'Welding', 'Circuits', 'Safety checks', 'Surveying', 'Materials', 'Fault finding', 'Technical drawing', 'Planning', 'Teamwork', 'Testing'],
    top: 'You flew into a crane. Heads up next time.', bottom: 'You hit the scaffolding. Site closed.',
    tips: [{ text: 'Bring a drawing or photo of something you made.', ...GUIDE.talk }, { text: 'Put numbers on it: size, cost, time saved.', ...GUIDE.cv }],
  },
  biz: {
    name: 'Business', jobs: '/opportunities?q=business&sort=closing', button: 'See business jobs closing soon', offer: 'Offer! You’ve got a deal',
    skills: ['Excel', 'Budgeting', 'Negotiating', 'Sales', 'Marketing', 'Presenting', 'Planning', 'Leadership', 'Customer service', 'Writing', 'Research', 'Networking'],
    top: 'You hit some red tape. It happens.', bottom: 'You hit an office block. Wrong floor.',
    tips: [{ text: 'A short presentation makes you hard to forget.', ...GUIDE.talk }, { text: 'Shop and bar work shows you can handle customers.', ...GUIDE.cv }],
  },
  special: {
    name: 'Special', jobs: '/calendar', button: 'See what’s closing soon', offer: 'Offer! Take a victory lap',
    skills: ['Courage', 'Quick thinking', 'Teamwork', 'Curiosity', 'Patience', 'Python', 'First aid', 'CAD', 'Excel', 'Sign language', 'Driving', 'Fresh start'],
    top: 'Caught in the chequered flag. So nearly.', bottom: 'Into the tyre wall. Good thing it’s bouncy.',
    tips: [{ text: 'Not sure which field? Try all five.', ...GUIDE.interview }, { text: 'Changing career? Start before you’re ready.', ...GUIDE.cv }],
  },
}

export const STREET_CRASH = 'You landed in the car park.'
