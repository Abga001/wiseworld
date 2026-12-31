// Grand Job Auto, phase 1: the three places on the high street, their CV tips and interview questions.
// Safe to edit. calmDelta moves the Calm Meter; correct marks the best answer.
export const PHASE1_JOBS = [
  {
    id: 'cafe',
    title: 'Café Shift Assistant',
    company: 'Corner Brew UK',
    category: 'W', // Work Experience
    color: '#2B5FB4',
    doorX: 200,
    doorY: 220,
    cvHint: 'Highlight teamwork, reliability, and customer service.',
    interview: [
      {
        q: 'A customer orders a complicated drink during the morning rush and seems stressed. What do you do?',
        options: [
          { text: 'Repeat the order calmly, smile, and let them know it’ll be right up.', calmDelta: +15, correct: true },
          { text: 'Tell them to wait their turn and read the menu.', calmDelta: -25, correct: false },
          { text: 'Ignore them and make the next drink first.', calmDelta: -30, correct: false },
        ],
      },
      {
        q: 'Trick question: We sometimes ask staff to stay 2 hours unpaid after close to "prove passion". Fair?',
        options: [
          { text: 'I’m happy to work hard, but I expect all scheduled and extra hours to be paid.', calmDelta: +20, correct: true },
          { text: 'Of course! Anything for the team.', calmDelta: -20, correct: false },
          { text: 'Walk out immediately.', calmDelta: -15, correct: false },
        ],
      },
      {
        q: 'Why do you want this role?',
        options: [
          { text: 'I want hands-on experience in a fast team and enjoy helping people.', calmDelta: +15, correct: true },
          { text: 'I literally just need any job right now.', calmDelta: -15, correct: false },
          { text: 'My mate told me the free coffee is good.', calmDelta: -10, correct: false },
        ],
      },
    ],
  },
  {
    id: 'tech',
    title: 'Junior Software Intern',
    company: 'ByteWorks East',
    category: 'I', // Internship
    color: '#E8553D',
    doorX: 480,
    doorY: 220,
    cvHint: 'Lead with small projects, GitHub links, and problem-solving.',
    interview: [
      {
        q: 'You hit a bug you can’t solve after 30 minutes. What’s your move?',
        options: [
          { text: 'Check the logs, write down what I tried, and ask a teammate for a quick pointer.', calmDelta: +15, correct: true },
          { text: 'Sit silently for two days hoping it fixes itself.', calmDelta: -25, correct: false },
          { text: 'Delete the failing test and push to main.', calmDelta: -35, correct: false },
        ],
      },
      {
        q: 'Trick question: Do you need to know 10 languages before starting an internship?',
        options: [
          { text: 'No—strong fundamentals and learning fast matter more.', calmDelta: +20, correct: true },
          { text: 'Yes, I mastered all 10 before age 12.', calmDelta: -20, correct: false },
          { text: 'I only use spreadsheets anyway.', calmDelta: -15, correct: false },
        ],
      },
      {
        q: 'How do you handle feedback on a code review?',
        options: [
          { text: 'Treat it as a chance to learn and ask clarifying questions.', calmDelta: +15, correct: true },
          { text: 'Take it personally and argue in the comments.', calmDelta: -25, correct: false },
          { text: 'Ignore it and merge anyway.', calmDelta: -30, correct: false },
        ],
      },
    ],
  },
  {
    id: 'hospital',
    title: 'Healthcare Lab Assistant',
    company: 'St. Jude NHS Hub',
    category: 'S', // Scheme / Science
    color: '#1B7F52',
    doorX: 760,
    doorY: 220,
    cvHint: 'Emphasise attention to detail, lab safety, and clear notes.',
    interview: [
      {
        q: 'You notice a sample label is smudged and hard to read. What do you do?',
        options: [
          { text: 'Stop, flag it to the supervisor, and follow the verification protocol.', calmDelta: +20, correct: true },
          { text: 'Guess the patient name from the handwriting.', calmDelta: -40, correct: false },
          { text: 'Bin it and say nothing.', calmDelta: -40, correct: false },
        ],
      },
      {
        q: 'Trick question: Is skipping a checklist step okay if the clinic is really busy?',
        options: [
          { text: 'No—safety checklists exist specifically for busy days.', calmDelta: +20, correct: true },
          { text: 'Yes, speed is more important than accuracy.', calmDelta: -35, correct: false },
          { text: 'Only on Fridays.', calmDelta: -20, correct: false },
        ],
      },
      {
        q: 'How do you stay organised with repetitive daily tasks?',
        options: [
          { text: 'Use checklists, double-check entries, and keep a tidy bench.', calmDelta: +15, correct: true },
          { text: 'Just keep it all in my head.', calmDelta: -20, correct: false },
          { text: 'Let someone else check my work every time.', calmDelta: -15, correct: false },
        ],
      },
    ],
  },
];
