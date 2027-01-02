// The library's little books. The first time you finish one, you get stars.
// Each book is a title, a colour and a few pages. Add your own here: keep the id at the front different for each.
import { SETTINGS as S } from './settings.js';
const $ = id => document.getElementById(id);
export const BOOKS = [
  ['tea', 'The Perfect Cuppa', '#c8402f', ['Warm the cup first. A cold cup steals the heat before you get a sip.', 'Give it four minutes. Tea is like a good joke: rush it and it falls flat.', 'Milk before or after? The whole town has argued about it for years. Nobody has won.']],
  ['dog', 'Dogs Who Follow', '#d79a5c', ['A dog who trots behind you is not slow. He is keeping an eye on things.', 'If he sits down, he has decided this is a good place to stop. He is usually right.', 'Biscuits help.']],
  ['ride', 'Two Wheels Good', '#3f86e0', ['A bike carries more than your arms ever could, and never asks for a rest.', 'Take corners wide, and look at where you want to go, not at the lamp post.', 'Hit a ramp at full speed and, for about a second, you own the sky.']],
  ['money', 'Mind the Pennies', '#4fae7a', ['Cash in your pocket is for today. Money in the bank is for that sofa you keep looking at.', 'Pay bills on a computer and you pay a little less. The phone is handy, but it costs you.', 'The richest person in town once swept the café floor.']],
  ['sell', 'Sold! How to Haggle', '#ffb23e', ['Ask for too little and it goes in a blink. Ask for a lot and you may wait.', 'There is a buyer for everything. Somebody, somewhere, needs one roller skate.', 'The best things turn up where nobody is looking. Keep your eyes on the pavement.']],
  ['train', 'Under Our Feet', '#22364e', ['The first tunnel was dug by mistake. They were looking for a lost spoon.', 'Five stations now: one in the middle, and one in every corner of town.', 'They never did find the spoon.']],
  ['night', 'The Town at Night', '#5a4fa8', ['When the lamps come on, the streets go quiet and the windows turn gold.', 'The baker starts at four. If you smell bread in the dark, that is why.', 'A nap in the afternoon is the easiest way to see it all.']],
  ['tower', 'Tall, Taller, Tallest', '#7fa8b0', ['Every tower has a lift and a set of stairs. Only one of them is good for you.', 'On the roof you can hear the sea, if nobody is on the phone.', 'The builder counted the floors twice and got two answers. He wrote down the bigger one.']],
  ['sea', 'Three Roads Out', '#46b9d6', ['East lies Glimmerton, where the lights never go off.', 'South, over the bridge, is Port Bellamy. Bring a coat.', 'West is New Harbour. The road is closed for now, but roads do not stay closed for ever.']],
  ['plant', 'Talking to Plants', '#56a341', ['Say good morning. It costs nothing, and the fern looks forward to it.', 'Water the soil, not the leaves. Nobody likes a wet hat.', 'If it droops, move it nearer the window. This also works on people.']],
  ['shoe', 'A Short History of Sneakers', '#e8433a', ['They were called sneakers because nobody could hear you coming.', 'A good pair makes you faster. A golden pair makes you faster and a bit smug.', 'Never throw the old ones out. Someone will give you a few pounds for them.']],
  ['kind', 'Small Favours', '#ff8fb0', ['Carry a parcel up the stairs and someone will remember it all week.', 'Neighbours ask for odd things. Say yes first, then find out what it was.', 'A town is just a lot of people being useful to each other.']],
];
export class Books {
  constructor(state, hooks) {
    Object.assign(this, { state, hooks }); this.panel = $('books'); this.open = null; $('booksdone').addEventListener('click', () => (this.open ? this.list() : this.show(false))); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); });
    $('booknext').addEventListener('click', () => { const q = this.open; if (!q) return; if (++q.page < q.b[3].length) { this.turn(); return; } const id = q.b[0], first = !state.read.has(id); state.read.add(id); this.list(); hooks.finished(first, q.b[1]); });
  }
  show(on) { this.panel.hidden = !on; if (on) { this.hooks.opened(); this.list(); } else this.open = null; }
  list() {
    this.open = null; const box = $('booklist'); box.replaceChildren(); box.hidden = false; $('bookpage').hidden = $('booknext').hidden = true; $('bookstitle').textContent = 'Books'; $('booksdone').textContent = 'Close'; const n = BOOKS.filter(b => this.state.read.has(b[0])).length; $('booksnote').hidden = false; $('booksnote').textContent = n === BOOKS.length ? 'You\'ve read every book in the library!' : `${n} of ${BOOKS.length} read. ${S.books.stars} stars for each new one.`;
    for (const b of BOOKS) { const e = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'), r = document.createElement('small'); e.type = 'button'; i.style.background = b[2]; t.textContent = b[1]; r.textContent = this.state.read.has(b[0]) ? 'Read' : `+${S.books.stars} stars`; e.className = this.state.read.has(b[0]) ? 'read' : ''; e.append(i, t, r); e.addEventListener('click', () => { this.open = { b, page: 0 }; this.turn(); }); box.append(e); }
  }
  turn() { const { b, page } = this.open; $('booklist').hidden = $('booksnote').hidden = true; $('bookpage').hidden = $('booknext').hidden = false; $('bookstitle').textContent = b[1]; $('bookpage').style.borderLeftColor = b[2]; $('bookpage').textContent = b[3][page]; $('booknext').textContent = page < b[3].length - 1 ? `Turn the page (${page + 1} of ${b[3].length})` : 'Finish the book'; $('booksdone').textContent = 'Put it back'; this.hooks.page(); }
}
