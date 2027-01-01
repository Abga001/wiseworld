// STAR answer builder: pick a common interview question, build the answer step by step, get quick checks.
import { useId, useMemo, useState } from 'react'
import ToolLayout from './ToolLayout.jsx'
import { useStoredState, uid } from './lib/storage.js'
import ui from '../styles/ui.module.css'
import t from './Tools.module.css'
import s from './StarBuilder.module.css'

const QUESTIONS = [
  { cat: 'Teamwork', q: 'Tell me about a time you worked well as part of a team.', look: 'How you get on with people, share work and help the team succeed.' },
  { cat: 'Teamwork', q: 'Describe a time you disagreed with someone you were working with.', look: 'That you stay calm, listen and find a way forward together.' },
  { cat: 'Problem solving', q: 'Tell me about a problem you solved.', look: 'How you work out what is wrong, weigh up options and act.' },
  { cat: 'Problem solving', q: 'Describe a time something went wrong. What did you do?', look: 'That you take responsibility and fix things instead of panicking.' },
  { cat: 'Pressure', q: 'Tell me about a time you worked to a tight deadline.', look: 'How you plan, prioritise and keep going when time is short.' },
  { cat: 'Customers', q: 'Describe a time you dealt with a difficult customer or member of the public.', look: 'Patience, clear communication and putting things right.' },
  { cat: 'Initiative', q: 'Give an example of when you took the lead.', look: 'That you step up, organise others and make decisions.' },
  { cat: 'Initiative', q: 'Tell me about a time you went above and beyond.', look: 'Effort and care beyond the minimum, and why it mattered.' },
  { cat: 'Learning', q: 'Tell me about a mistake you made and what you learnt.', look: 'Honesty, and what you now do differently. Pick a real but small mistake.' },
  { cat: 'Learning', q: 'Describe a time you had to learn something new quickly.', look: 'How you pick things up: asking, practising, using what is around you.' },
  { cat: 'Communication', q: 'Tell me about a time you explained something complicated.', look: 'That you can make things clear for the person in front of you.' },
]

const PARTS = [
  { k: 's', name: 'Situation', ask: 'Where were you and what was going on? Set the scene in one or two sentences.', eg: 'In my part-time job at a busy café, two staff called in sick on a Saturday morning.' },
  { k: 't', name: 'Task', ask: 'What did you need to do? What was your responsibility or goal?', eg: 'I had to keep the queue moving and make sure every order was right, with half the usual team.' },
  { k: 'a', name: 'Action', ask: 'What did YOU do, step by step? This is the longest part. Say "I", not "we".', eg: 'I split the jobs so one person took orders while I made drinks, I told customers about the wait as they arrived, and I prepped the most popular orders in batches during quiet moments.' },
  { k: 'r', name: 'Result', ask: 'What happened because of what you did? Use a number if you can, and say what you learnt.', eg: 'We served about 200 customers with no complaints, and my manager used my job split the next time we were short. I learnt that telling people early stops frustration building.' },
]

const words = (txt) => (txt.trim() ? txt.trim().split(/\s+/).length : 0)
const count = (txt, re) => (txt.match(re) || []).length
const EMPTY = { q: QUESTIONS[0].q, s: '', t: '', a: '', r: '' }

function checks(d) {
  const w = { s: words(d.s), t: words(d.t), a: words(d.a), r: words(d.r) }
  const total = w.s + w.t + w.a + w.r
  const out = []
  if (!total) return { total, out }
  const i = count(d.a, /\b(I|I'm|I've|I'd|me|my)\b/g), we = count(d.a, /\b(we|we're|we've|our|us)\b/gi)
  out.push(w.a && i >= we ? { ok: true, text: 'Your Action talks about what you did.' } : { ok: false, text: 'Say "I" more than "we" in the Action, so they hear what you did.' })
  out.push(total && w.a >= total * 0.35 ? { ok: true, text: 'The Action is the biggest part. Good.' } : { ok: false, text: 'Make the Action the biggest part: around half of your answer.' })
  out.push(/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|fifty|hundred|thousand|dozen|half|double|twice|percent|every|all|none|first|fastest|record)\b|%|no complaints/i.test(d.r) ? { ok: true, text: 'Your Result has something measurable.' } : { ok: false, text: 'Add a number or clear outcome to the Result (how many, how much, how fast).' })
  out.push(/learn|learnt|learned|next time|now I|since then|taught me/i.test(d.r) ? { ok: true, text: 'You say what you learnt.' } : { ok: false, text: 'End with what you learnt or would do again.' })
  out.push(total >= 120 && total <= 320 ? { ok: true, text: 'A good length for a spoken answer.' } : { ok: false, text: total < 120 ? 'Add a little more detail: aim for 150 to 300 words.' : 'Trim it down: aim for 150 to 300 words so it stays under two minutes.' })
  return { total, out }
}

const assembled = (d) => [d.s, d.t, d.a, d.r].map((x) => x.trim()).filter(Boolean).join(' ')

export default function StarBuilder() {
  const [d, setD] = useStoredState('ww.star.draft', EMPTY)
  const [saved, setSaved] = useStoredState('ww.star.saved', [])
  const [cat, setCat] = useState('All')
  const [showEg, setShowEg] = useState(false)
  const [note, setNote] = useState('')
  const id = useId()
  const set = (k) => (e) => setD((o) => ({ ...o, [k]: e.target.value }))
  const cats = ['All', ...new Set(QUESTIONS.map((x) => x.cat))]
  const list = QUESTIONS.filter((x) => cat === 'All' || x.cat === cat)
  const current = QUESTIONS.find((x) => x.q === d.q)
  const { total, out } = useMemo(() => checks(d), [d])
  const text = assembled(d)
  const secs = Math.round((total / 140) * 60)

  const saveAnswer = () => {
    if (!text) return
    setSaved((l) => [{ id: uid(), ...d, when: Date.now() }, ...l.filter((x) => !(x.q === d.q && assembled(x) === text))])
    setNote('Answer saved below.')
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${d.q}\n\n${text}`); setNote('Copied.') } catch { setNote('Your browser blocked copying. Select the answer text and copy it instead.') }
  }

  return (
    <ToolLayout title="STAR answer builder" accent="#F2B705"
      lead="Most interviews ask you to describe a time you did something. STAR keeps your answer clear: the Situation, your Task, the Action you took and the Result.">
      <div className={s.layout}>
        <div className={s.main}>
          <section className={t.panel} aria-labelledby={`${id}-qh`}>
            <h2 id={`${id}-qh`} className={t.sectionTitle}>1. Pick a question</h2>
            <div className={t.chips} role="group" aria-label="Question type">
              {cats.map((c) => <button key={c} type="button" className={t.chip} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
            </div>
            <ul className={s.questions}>
              {list.map((x) => (
                <li key={x.q}>
                  <button type="button" className={s.question} aria-pressed={d.q === x.q} onClick={() => setD((o) => ({ ...o, q: x.q }))}>{x.q}</button>
                </li>
              ))}
            </ul>
            <div className={ui.field}>
              <label htmlFor={`${id}-own`} className={ui.label}>Or type your own question</label>
              <input id={`${id}-own`} className={ui.input} value={d.q} onChange={set('q')} />
            </div>
            {current && <p className={s.look}><b>What they are looking for:</b> {current.look}</p>}
            <p className={t.small}>No work experience yet? School or college projects, sport, volunteering, part-time jobs, caring for someone and hobbies all make good examples.</p>
          </section>

          <section className={t.panel} aria-labelledby={`${id}-bh`}>
            <div className={s.buildHead}>
              <h2 id={`${id}-bh`} className={t.sectionTitle}>2. Build your answer</h2>
              <label className={s.egToggle}><input type="checkbox" checked={showEg} onChange={(e) => setShowEg(e.target.checked)} /> Show examples</label>
            </div>
            {PARTS.map((p) => (
              <div key={p.k} className={s.part}>
                <label htmlFor={`${id}-${p.k}`} className={s.partLabel}><span className={s.letter}>{p.name[0]}</span>{p.name}</label>
                <p className={ui.hint} id={`${id}-${p.k}-hint`}>{p.ask}</p>
                {showEg && <p className={s.eg}>Example: {p.eg}</p>}
                <textarea id={`${id}-${p.k}`} className={`${ui.input} ${s.area}`} rows={p.k === 'a' ? 5 : 3} value={d[p.k]} onChange={set(p.k)} aria-describedby={`${id}-${p.k}-hint`} />
                <span className={s.wc}>{words(d[p.k])} words</span>
              </div>
            ))}
          </section>
        </div>

        <aside className={s.side} aria-label="Your answer">
          <div className={t.panel}>
            <h2 className={t.sectionTitle}>3. Your answer</h2>
            <p className={s.q}>{d.q}</p>
            {text ? <p className={s.answer}>{text}</p> : <p className={t.small}>Your answer builds here as you type.</p>}
            <p className={s.stats}><b>{total}</b> words · about <b>{secs >= 60 ? `${Math.floor(secs / 60)} min ${secs % 60} s` : `${secs} s`}</b> to say</p>
            {out.length > 0 && (
              <ul className={s.checks} aria-label="Checks">
                {out.map((c) => <li key={c.text} className={c.ok ? s.ok : s.todo}>{c.text}</li>)}
              </ul>
            )}
            <div className={s.btns}>
              <button type="button" className={ui.button} disabled={!text} onClick={saveAnswer}>Save answer</button>
              <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={!text} onClick={copy}>Copy</button>
              <button type="button" className={ui.linkButton} onClick={() => setD((o) => ({ ...EMPTY, q: o.q }))}>Clear</button>
            </div>
            <p className={t.small} role="status" aria-live="polite">{note}</p>
            <p className={t.small}>Practise saying it out loud. Aim for natural, not word-perfect.</p>
          </div>

          {saved.length > 0 && (
            <div className={t.panel}>
              <h2 className={t.sectionTitle}>Saved answers</h2>
              <ul className={s.saved}>
                {saved.map((x) => (
                  <li key={x.id}>
                    <p className={s.savedQ}>{x.q}</p>
                    <p className={s.savedA}>{assembled(x).slice(0, 140)}{assembled(x).length > 140 ? '…' : ''}</p>
                    <div className={s.btns}>
                      <button type="button" className={t.iconBtn} onClick={() => { setD({ q: x.q, s: x.s, t: x.t, a: x.a, r: x.r }); setNote('Loaded. Edit it, then save again.'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Open</button>
                      <button type="button" className={`${t.iconBtn} ${t.danger}`} onClick={() => setSaved((l) => l.filter((y) => y.id !== x.id))} aria-label={`Delete saved answer to: ${x.q}`}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </ToolLayout>
  )
}
