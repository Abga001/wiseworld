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
  site: { name: 'Site kit: hi-vis and boots', needs: [['hivis'], ['boots']], good: 'Hi-vis and boots. They can show you round the site straight away.', tip: 'Confirm the site’s PPE requirements in advance and follow its safety rules.' },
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
    ['Stop, tell the supervisor and follow the correction procedure.', 'Always follow the sample verification protocol; never guess.'],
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

// Phase 2 content. All employers and interviews in the game are fictional.
export const FIELDS = [
  {id:'driver', name:'Special', subtitle:'WiseWorld racer', colour:'#e8553d'},
  {id:'tech', name:'Tech', subtitle:'Computing & digital', colour:'#ab83ff'},
  {id:'medicine', name:'Medicine', subtitle:'Health & care', colour:'#53d0c0'},
  {id:'engineering', name:'Engineering', subtitle:'Engineering & science', colour:'#f2b705'},
  {id:'business', name:'Business', subtitle:'Business & finance', colour:'#88a7e6'},
]
export const META = {
  library:{sign:'LIBRARY', instruction:'Print a fresh batch of five CVs. Tailor your CV for each role in real life.'},
  charity:{sign:'CHARITY SHOP', instruction:'Check the employer’s dress code first. Buy what you need within your £18 budget.'},
  home:{sign:'HOME', instruction:'Check your shift plan, or wait for a call-back.'},
  park:{sign:'TOWN PARK', instruction:'A quiet place to take a breather.'},
  cafe:{sign:'CORNER BREW', name:'Corner Brew UK', role:'Café Shift Assistant', category:'W', color:'#2b5fb4', cvHint:'Highlight teamwork, reliability and customer service.'},
  tech:{sign:'BYTEWORKS', name:'ByteWorks East', role:'Junior Software Intern', category:'I', color:'#e8553d', cvHint:'Lead with relevant projects, GitHub links and examples of problem-solving.'},
  care:{sign:'HEALTH HUB', name:'St Jude Health Hub', role:'Healthcare Assistant', category:'S', color:'#1b7f52', cvHint:'Emphasise empathy, attention to detail and clear communication.'},
  works:{sign:'RIVERSIDE', name:'Riverside Works', role:'Engineering Apprentice', category:'W', color:'#2b5fb4', cvHint:'Show practical skills, teamwork and safety awareness.'},
  lab:{sign:'CITY LAB', name:'City Lab', role:'Laboratory Assistant', category:'S', color:'#1b7f52', cvHint:'Describe careful record-keeping, safe working and attention to detail.'},
  hotel:{sign:'GRAND HOTEL', name:'Grand Hotel', role:'Receptionist', category:'E', color:'#f2b705', cvHint:'Give examples of communication, organisation and helping guests.'},
  council:{sign:'TOWN HALL', name:'Town Hall', role:'Administrative Assistant', category:'E', color:'#f2b705', cvHint:'Show prioritisation, accuracy and clear written communication.'},
  garage:{sign:'KERB GARAGE', name:'Kerb Garage', role:'Trainee Mechanic', category:'I', color:'#e8553d', cvHint:'Show your interest in practical work, learning and safe procedures.'},
  scam:{sign:'NOTICE BOARD', name:'Suspicious job advert', instruction:'Guaranteed interview. Pay a £50 reservation fee today to secure your place.', tip:'Never pay to apply for a job. Verify the employer using its official careers site and report suspicious adverts.'}
}
export const LOCATIONS = Object.fromEntries(Object.entries(PLACES).map(([id,p])=>[id,{...p,...META[id],id}]))
LOCATIONS.scam={...META.scam,id:'scam',color:'#e8553d'}
export const COPY = {
  intro:'Start with £18 and no CVs. Explore the town, connect with employers and land an offer before 5:30pm.',
  fictional:'A fictional town and simulated recruitment day. Real employers may require online applications and different timelines.',
  offer:'You got the offer! Good preparation, thoughtful answers and following the employer’s instructions paid off.',
  noOffer:'No offer today. That does not mean you failed at job hunting. Each application is a chance to learn; keep applying and follow up politely once.',
  noCall:'Not every employer replies. Try more places and check official careers pages.',
  scamLoss:'The advert was a scam. You lost your available budget. Do not pay to apply for jobs.',
  scamReport:'Advert reported. You protected your money and earned reputation.',
  dressBad:'Your kit does not match the requested dress code. Check the invitation and visit the charity shop.',
  safeLab:'Stop, inform your supervisor and follow the sample-identification and correction procedure. Never guess or relabel a sample without verification.',
  travel:'To move, hold the arrow keys, WASD or the direction buttons. Approach a marked doorway or the parked car and use ACT (E or Space).',
}
export const PHASE2_CONFIG={...CONFIG,secondsPerMinute:.65,callDelay:24,interviewIn:100,late:20,applyGoal:3,cvsPerPrint:5,minutes:{...CONFIG.minutes,print:10,handIn:7,shop:5,crash:8}}
export const CATEGORIES={W:'Work experience',I:'Internship',S:'Scheme',E:'Employment'}
