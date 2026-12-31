// Grand Job Auto: the parts that are safe to edit. Timings, money, places, replies and interview questions.

export const CONFIG = {
  playPath: '/play/grand-job-auto',
  startMoney: 18,          // pounds for the charity shop
  cvsPerPrint: 5,          // CVs you get at the library
  dayStart: 9 * 60,        // 9:00am, in minutes
  dayEnd: 17 * 60 + 30,    // 5:30pm
  secondsPerMinute: 0.3,   // real seconds for one minute of game time
  minutes: { print: 20, handIn: 10, shop: 15, crash: 15 },
  applyGoal: 3,            // CVs to hand in before anyone calls back
  callDelay: 30,           // game minutes after your third CV before a call can come
  interviewIn: 120,        // the interview is this many game minutes after the call
  late: 10,                // minutes they will wait for you
}

// What you can buy at the charity shop. tags say which dress codes an item helps with.
// slot: you can wear one thing per slot (one pair of shoes, say).
export const CLOTHES = {
  shirt: { slot: 'top', name: 'Plain shirt', price: 4, color: '#f4f1e8', tags: ['smart', 'casual'] },
  blazer: { slot: 'jacket', name: 'Blazer', price: 8, color: '#2B5FB4', tags: ['smart'] },
  smartShoes: { slot: 'feet', name: 'Smart shoes', price: 7, color: '#3a2a20', tags: ['smart', 'casual'] },
  trainers: { slot: 'feet', name: 'Clean trainers', price: 5, color: '#ffffff', tags: ['casual'] },
  hivis: { slot: 'vest', name: 'Hi-vis vest', price: 3, color: '#d6f04f', tags: ['site'] },
  boots: { slot: 'feet', name: 'Safety boots', price: 6, color: '#6b4a2a', tags: ['site'] },
  partyhat: { slot: 'hat', name: 'Party hat', price: 2, color: '#E8553D', tags: ['silly'] },
  flipflops: { slot: 'feet', name: 'Flip-flops', price: 1, color: '#1fa596', tags: ['silly'] },
}

// Each dress code needs one item from each list.
export const DRESS = {
  smart: { name: 'Smart', needs: [['shirt'], ['smartShoes']], good: 'You look ready for business. Good start.', tip: 'Smart usually means a plain shirt and smart shoes. A blazer is a bonus, not a must.' },
  casual: { name: 'Smart casual', needs: [['shirt'], ['trainers', 'smartShoes']], good: 'Neat and relaxed. Just right.', tip: 'Smart casual: a plain shirt with clean shoes or trainers.' },
  site: { name: 'Site kit: hi-vis and boots', needs: [['hivis'], ['boots']], good: 'Hi-vis and boots. They can show you round the site straight away.', tip: 'On a site visit, no hi-vis or boots usually means no entry.' },
}

// The places on the map. label: what's painted on the roof (7 letters at most).
export const PLACES = {
  home: { name: 'Home', label: 'HOME', color: '#e7a3b8' },
  library: { name: 'Library', label: 'LIBRARY', color: '#c9b48f' },
  charity: { name: 'Charity shop', label: 'CHARITY', color: '#b89ad9' },
  park: { name: 'Park', label: '', color: null },
  cafe: { name: 'Café Rosa', label: 'CAFE', color: '#e27d5a', employer: true, role: 'Barista', dress: 'casual' },
  tech: { name: 'Tech Studio', label: 'TECH', color: '#8fb4d9', employer: true, role: 'Junior developer', dress: 'casual' },
  care: { name: 'Oak Care Home', label: 'CARE', color: '#d9d4c4', employer: true, role: 'Care assistant', dress: 'smart' },
  works: { name: 'Riverside Works', label: 'WORKS', color: '#f2c14e', employer: true, role: 'Engineering apprentice', dress: 'site' },
  lab: { name: 'City Lab', label: 'LAB', color: '#9fd3b0', employer: true, role: 'Lab assistant', dress: 'smart' },
  hotel: { name: 'Grand Hotel', label: 'HOTEL', color: '#d9b38f', employer: true, role: 'Receptionist', dress: 'smart' },
  council: { name: 'Town Hall', label: 'COUNCIL', color: '#a8d1e7', employer: true, role: 'Admin assistant', dress: 'smart' },
  garage: { name: 'Kerb Garage', label: 'GARAGE', color: '#c4c9d9', employer: true, role: 'Trainee mechanic', dress: 'site' },
}

// Map layout, row by row (3 blocks across, 4 down).
export const LAYOUT = [
  ['library', 'cafe', 'tech'],
  ['charity', 'home', 'care'],
  ['works', 'park', 'lab'],
  ['hotel', 'council', 'garage'],
]

export const HIRING_PER_DAY = 4 // of the 8 employers, this many are hiring each day

// what they say when you hand in a CV
export const REPLY_HIRING = ['Thanks! We’re hiring, so leave it with us.', 'Perfect timing. We’ll give you a call.', 'Great, the manager’s looking at CVs today.']
export const REPLY_NOT = [
  { text: 'Sorry, we’re not hiring right now. Try again in a few weeks.', tip: 'Not now isn’t never. Keep a list and check back.' },
  { text: 'We only take applications online. It’s on our website.', tip: 'Lots of employers only hire online. Check their careers page.' },
  { text: 'Leave it with us.', tip: 'Some places never reply. That’s on them, not you.' },
  { text: 'The manager’s out today. Could you email it?', tip: 'Always ask for a name and an email address.' },
]

// interview questions: one for the job, then two general ones. The first answer is the best one.
const GENERAL = [
  { q: 'Tell me about yourself.', a: [
    ['I’ve just finished my course, I love solving problems, and I’ve worked weekends in a shop.', 'Short, relevant, finished. Nice.'],
    ['Where do I start? I was born in…', 'Keep it to your work and what you’re good at.'],
    ['Not much to say really.', 'Sell yourself a bit. Two or three facts is plenty.']] },
  { q: 'Tell me about a time you solved a problem.', a: [
    ['Our rota kept clashing, so I set up one shared calendar. No clashes for three months.', 'Situation, action, result. Textbook.'],
    ['I’m a natural problem solver. Everyone says so.', 'Give a real example, not a claim.'],
    ['I try to avoid problems.', 'They want to see how you handle them.']] },
  { q: 'Why do you want to work here?', a: [
    ['I’ve used this place for years and I want to help run it well.', 'Showing you know them goes a long way.'],
    ['I need a job.', 'Honest, but tell them why this one.'],
    ['My mate works here and says it’s easy.', 'Keep the reasons about the work.']] },
  { q: 'What would you like to get better at?', a: [
    ['Speaking up in groups. I’ve started leading our team meetings to practise.', 'A real weakness with a plan. Great answer.'],
    ['I work too hard.', 'Interviewers hear this a lot. Be genuine.'],
    ['Nothing really.', 'Everyone has something. Pick one and show you’re on it.']] },
  { q: 'Do you have any questions for us?', a: [
    ['What would a really good first three months look like?', 'Great question. It shows you’re thinking ahead.'],
    ['How soon can I have a holiday?', 'Save that one for after the offer.'],
    ['No, I’m good.', 'Always have one question ready.']] },
]
const FOR_ROLE = {
  cafe: { q: 'It’s busy and a customer is angry about a wait. What do you do?', a: [
    ['Apologise, tell them how long it’ll be, and check their order is right.', 'Calm and practical. They’ll trust you on a busy shift.'],
    ['Tell them everyone has to wait.', 'True, but how you say it matters.'],
    ['Pretend I didn’t hear.', 'Ignoring it makes it worse.']] },
  tech: { q: 'You’re stuck on a bug for an hour. What do you do?', a: [
    ['Write down what I’ve tried, then ask a teammate for a fresh pair of eyes.', 'Asking for help well is a real skill.'],
    ['Keep going all night until it works.', 'Persistence is good, but don’t burn out alone.'],
    ['Delete it and hope nobody notices.', 'That bug will be back.']] },
  care: { q: 'A resident seems upset and won’t eat. What do you do?', a: [
    ['Sit with them, ask gently what’s wrong, and let the nurse know.', 'Kind and safe. That’s the job.'],
    ['Take the plate away. Their choice.', 'Choice matters, but check they’re OK.'],
    ['Tell them to cheer up.', 'Listening helps more than telling.']] },
  works: { q: 'You spot a guard missing on a machine. What do you do?', a: [
    ['Stop, keep people away, and tell the supervisor straight away.', 'Safety first. Exactly right.'],
    ['Work around it carefully.', 'Never work round a safety problem.'],
    ['Leave it. Not my machine.', 'Safety is everyone’s job.']] },
  lab: { q: 'You notice you labelled a sample wrong. What do you do?', a: [
    ['Own up, relabel it, and note what happened so it doesn’t repeat.', 'Honesty in a lab is everything.'],
    ['Fix it quietly.', 'Always record mistakes in a lab.'],
    ['Hope it doesn’t matter.', 'Wrong labels can ruin whole studies.']] },
  hotel: { q: 'A guest arrives and their room isn’t ready. What do you say?', a: [
    ['Apologise, give a time, and offer to store their bags while they wait.', 'Friendly and helpful. Perfect front desk.'],
    ['Say housekeeping is slow today.', 'Don’t blame the team in front of guests.'],
    ['Tell them to come back later.', 'Offer something while they wait.']] },
  council: { q: 'You get two urgent jobs at once. How do you choose?', a: [
    ['Ask which deadline matters most, then tell both people when to expect it.', 'Clear and organised.'],
    ['Do whichever is easier.', 'Easy isn’t always most important.'],
    ['Panic.', 'Take a breath and ask.']] },
  garage: { q: 'A customer asks if their car is safe, and you’re not sure. What do you say?', a: [
    ['I’ll check with the mechanic in charge and come straight back to you.', 'Never guess about safety.'],
    ['Yeah, it’ll be fine.', 'Don’t guess. Check.'],
    ['No idea, mate.', 'Offer to find out.']] },
}
export function interviewFor(id, shuffle) {
  return [FOR_ROLE[id], ...shuffle(GENERAL).slice(0, 2)]
}
