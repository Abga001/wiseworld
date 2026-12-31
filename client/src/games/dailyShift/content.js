// Daily Shift: the parts that are safe to edit. Links, timings, lives, and every word in the games.

export const CONFIG = {
  playPath: '/play/daily-shift',
  jobs: '/calendar',                       // where "See what's closing soon" goes
  coffees: 3,                              // lives
  speedUp: 0.88,                           // rounds 6 to 9 get this much of the normal time
  seconds: { trim: 10, spot: 12, dress: 9, stack: 20, send: 9, dodge: 8 },
};

export const GUIDES = {
  cv:        { url: '/guides/cv-writing', name: 'Read the CV guide' },
  interview: { url: '/guides/interview-preparation', name: 'Read the interview guide' },
  apply:     { url: '/guides/applications-and-cover-letters', name: 'Read the applications guide' }
};

/* ============ 2. WORDS. Add, change or remove freely ============ */
export const CONTENT = {
  // keep: lines that belong. junk: exactly two that don't.
  trim: [
    { name: 'Sam Carter', keep: ['Final-year robotics project', 'Supervisor, weekend café job', 'Volunteer coding tutor', 'Python, SQL, Excel'], junk: ['Grade 1 recorder, aged 7', 'Star sign: Leo'], why: 'Every line should help you get this job.' },
    { name: 'Priya Shah', keep: ['Care home assistant, 2 years', 'First aid certificate', 'BSc Nursing', 'Night shifts on a busy ward'], junk: ['Marital status: single', 'Passport photo attached'], why: 'UK CVs leave out photos and marital status.' },
    { name: 'Owen Price', keep: ['Bike repair, own business', 'Engineering apprenticeship', 'CAD: SolidWorks', 'Clean driving licence'], junk: ['Date of birth: 4 May 1998', 'Once met a celebrity'], why: 'Leave your date of birth off a UK CV.' },
    { name: 'Ada Bello', keep: ['Lab technician, 3 years', 'Trained four new starters', 'BSc Chemistry', 'Data analysis in R'], junk: ['Hates mornings', 'My ex-boss was awful'], why: 'Be honest, but don’t argue against yourself.' },
    { name: 'Leo Grant', keep: ['Warehouse team leader', 'Evening course in Python', 'Cut picking errors by a third', 'Forklift licence'], junk: ['Email: partyleo99', 'High score at bowling'], why: 'Use a plain email address with your name in it.' },
    { name: 'Mei Lin', keep: ['Built a weather app', 'Hackathon team lead', 'Shop assistant, weekends', 'GitHub: 12 projects'], junk: ['Height: 5 foot 4', 'Good at sleeping'], why: 'If it wouldn’t come up at work, cut it.' },
    { name: 'Tom Reid', keep: ['Returned to work after caring', 'School governor, 3 years', 'Accounts for a small charity', 'Excel and Sage'], junk: ['Swimming badge, 1994', 'Favourite colour: teal'], why: 'Unpaid work counts. Badges from 1994 don’t.' },
    { name: 'Zara Khan', keep: ['Pharmacy counter assistant', 'Fluent in Urdu and English', 'A levels: Biology, Chemistry', 'St John Ambulance volunteer'], junk: ['Lost my last job for lateness', 'Has seen every zombie film'], why: 'A CV is for your best evidence.' }
  ],
  // put *stars* round the wrong word. fix: what it should say.
  spot: [
    { text: 'Two years as shift *manger* of a busy café.', fix: 'manager' },
    { text: 'Supported *patience* on a busy hospital ward.', fix: 'patients' },
    { text: 'I am applying for the *roll* of lab assistant.', fix: 'role' },
    { text: 'Please find my CV *attacked* to this email.', fix: 'attached' },
    { text: 'I look forward to hearing *form* you soon.', fix: 'from' },
    { text: 'Last summer I *lead* a team of four people.', fix: 'led' },
    { text: 'Ordered the *stationary* for the whole office.', fix: 'stationery' },
    { text: 'I could *of* worked anywhere but I chose you.', fix: 'have' },
    { text: 'My new system had a big *affect* on sales.', fix: 'effect' },
    { text: 'I pay close attention to *detial* in the lab.', fix: 'detail' },
    { text: '*Their* is nothing I enjoy more than coding.', fix: 'There' },
    { text: 'Tested and repaired electrical *circus* daily.', fix: 'circuits' }
  ],
  // right and wrong: three icon names each, from the ICONS list below.
  dress: [
    { sub: 'Building site visit, 9am. Pick three.', right: ['hat', 'vest', 'boot'], wrong: ['flip', 'helm', 'mug'], why: 'No hat, vest or boots usually means no entry.' },
    { sub: 'First day in the lab. Pick three.', right: ['labcoat', 'goggles', 'gloves'], wrong: ['flip', 'sunnies', 'mug'], why: 'Covered feet, covered eyes, and no drinks in the lab.' },
    { sub: 'Office interview. Pick three.', right: ['shirt', 'shoes', 'notebook'], wrong: ['helm', 'slippers', 'partyhat'], why: 'Not sure what to wear? Ask them. It’s a normal question.' },
    { sub: 'Video interview at home. Pick three.', right: ['shirt', 'laptop', 'headset'], wrong: ['sunnies', 'partyhat', 'helm'], why: 'Test your sound and camera the day before.' },
    { sub: 'First shift on the ward. Pick three.', right: ['tunic', 'badge', 'shoes'], wrong: ['watch', 'flip', 'scarf'], why: 'Wards want you bare below the elbows, so no watch.' },
    { sub: 'Engineering workshop. Pick three.', right: ['goggles', 'boot', 'badge'], wrong: ['scarf', 'flip', 'sunnies'], why: 'Nothing loose goes near a moving machine.' }
  ],
  // star: situation, task, action, result, in that order.
  stack: [
    { q: 'Tell me about a problem you solved.', star: ['Two café shifts kept clashing.', 'I was asked to fix the rota.', 'I built one shared calendar.', 'No clashes for three months.'] },
    { q: 'Tell me about a time you worked in a team.', star: ['Our group project lost a member.', 'We still had to finish on time.', 'I split the work and ran check-ins.', 'We handed it in a day early.'] },
    { q: 'When did you deal with someone upset?', star: ['A visitor was angry about a delay.', 'I had to calm things down.', 'I listened, then found a nurse.', 'She thanked me before she left.'] },
    { q: 'Tell me about a mistake you made.', star: ['I sent a customer the wrong order.', 'I needed to put it right that day.', 'I owned up and drove it over.', 'They stayed, and I added a check.'] },
    { q: 'When did you learn something quickly?', star: ['Our lab software changed overnight.', 'I had to train five people on it.', 'I taught myself, then wrote a guide.', 'Everyone was using it by Friday.'] },
    { q: 'Tell me about a time you led something.', star: ['Our charity run had no organiser.', 'I took on finding volunteers.', 'I called local clubs every evening.', 'Forty people signed up.'] }
  ],
  // say: the excuse. bait: the button that makes it worse.
  send: [
    { say: 'Change the font one more time?', bait: 'Change font' }, { say: 'Do it tomorrow?', bait: 'Tomorrow' },
    { say: 'Are you really 100% ready?', bait: 'Not yet' }, { say: 'Reorganise your desk first?', bait: 'Tidy desk' },
    { say: 'You only match 7 of their 10 points.', bait: 'Give up' }, { say: 'Wait for a better one?', bait: 'Wait' },
    { say: 'Watch one quick video?', bait: 'Just one' }, { say: 'Ask nine more people to read it?', bait: 'Ask them' },
    { say: 'Someone else will probably get it.', bait: 'Probably' }, { say: 'Have a snack first?', bait: 'Snack' }
  ],
  dodge: [
    { scam: 'Pay £50 to hold your interview slot', safe: 'Interview in Leeds. We cover your train', why: 'Never pay to apply or to be interviewed.' },
    { scam: '£900 a week. No interview. Message us now', safe: '£24,500 a year. Two short interviews', why: 'Big money and no interview is a warning sign.' },
    { scam: 'Send a photo of your bank card to apply', safe: 'Send your CV and a short cover letter', why: 'Nobody needs your card details to read a CV.' },
    { scam: 'Buy your starter kit. We’ll pay you back', safe: 'Laptop provided on your first day', why: 'Being asked to buy kit up front is a common trick.' },
    { scam: 'Offer ends in 5 minutes. Pay to keep it', safe: 'Offer in writing. Take a few days', why: 'Rushing you is how scams work.' },
    { scam: 'Get money in your account and pass it on', safe: 'Paid monthly. Contract before you start', why: 'Moving other people’s money can make you part of a crime.' },
    { scam: 'Email our boss at bigbank.jobs99@ freemail', safe: 'Apply on the company’s own careers page', why: 'Check the advert on the company’s own website.' },
    { scam: 'You’re hired! No need to apply first', safe: 'Thanks for applying. Are you free Tuesday?', why: 'A job offer you never applied for isn’t a job offer.' }
  ],
  // good: a full answer. ramble: what comes out if you hold on too long.
  boss: [
    { q: 'So, why do you want to work here?', good: 'I used your app all through college, and I want to help build the next version.', ramble: 'Also my cousin parks near here, and he once saw a fox…' },
    { q: 'What are you good at?', good: 'Staying calm. I ran a packed café on my own when two people were off sick.', ramble: 'I’m also good at toast. Not burnt. Well, once…' },
    { q: 'What would you like to get better at?', good: 'Speaking up in big groups. I’ve started leading our weekly meeting to practise.', ramble: 'And parking. And cooking. And replying to texts…' },
    { q: 'You’re changing career. Why now?', good: 'I’ve spent ten years solving problems with people. Now I want to solve them with code.', ramble: 'My horoscope was also very clear about it…' },
    { q: 'Do you have any questions for us?', good: 'Yes. What would a really good first three months look like?', ramble: 'And is there a microwave? What wattage? Who cleans it…' },
    { q: 'Tell us a bit about yourself.', good: 'I’m a biology graduate who loves data. I’ve just finished a project on sleep.', ramble: 'I was born on a Tuesday. It was raining, I’m told…' }
  ]
};
export const ICONS = { hat: 'Hard hat', vest: 'Hi-vis', boot: 'Safety boots', flip: 'Flip-flops', helm: 'Racing helmet', mug: 'Coffee', labcoat: 'Lab coat', goggles: 'Safety goggles', gloves: 'Gloves', sunnies: 'Sunglasses', shirt: 'Smart shirt', shoes: 'Plain shoes', notebook: 'Notebook', slippers: 'Slippers', partyhat: 'Party hat', laptop: 'Laptop', headset: 'Headset', tunic: 'Tunic', badge: 'ID badge', watch: 'Wristwatch', scarf: 'Long scarf' };

/* ============ 3. THE GAMES ============
   size: command word width as % of the screen. learnt: shown on the results screen when you win it. */
export const KINDS = {
  trim:  { word: 'TRIM!',  size: 22,   bg: '#F2B705', ink: '#000', about: 'Cut the junk off a CV', learnt: 'Cutting a CV down to what matters', guide: 'cv' },
  spot:  { word: 'SPOT!',  size: 22,   bg: '#2B5FB4', ink: '#fff', about: 'Find the typo', learnt: 'Catching the typo spell-check missed', guide: 'cv' },
  dress: { word: 'DRESS!', size: 17.8, bg: '#E8553D', ink: '#000', about: 'Grab the right kit', learnt: 'Turning up in the right kit', guide: 'interview' },
  stack: { word: 'STACK!', size: 18,   bg: '#1B7F52', ink: '#fff', about: 'Put an answer in order', learnt: 'Situation, task, action, result', guide: 'interview' },
  send:  { word: 'SEND!',  size: 21.5, bg: '#F2B705', ink: '#000', about: 'Beat the deadline', learnt: 'Sending it before it closed', guide: 'apply' },
  dodge: { word: 'DODGE!', size: 17.4, bg: '#2B5FB4', ink: '#fff', about: 'Steer clear of the scam', learnt: 'Dodging a scam job ad', guide: null },
  boss:  { word: 'BOSS ROUND', size: 17, bg: '#0c0c1c', ink: '#fff', about: 'Survive the interview', learnt: 'Answering fully, then stopping', guide: 'interview' }
};

// the line under each command word
export const subText = (k, item) => ({
  trim: 'Swipe two lines off this CV.', spot: 'One word is wrong. Tap it.', dress: item.sub,
  stack: 'Tap the cards in the right order.', send: 'Close the excuses. Hit send.',
  dodge: 'One ad is a scam. Take the other lane.', boss: 'Hold to talk. Let go in the green.',
})[k];
