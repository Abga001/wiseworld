// CV builder: fill in sections with tips, see a live preview, then print or save as PDF.
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import ToolLayout from './ToolLayout.jsx'
import { useStoredState, uid } from './lib/storage.js'
import ui from '../styles/ui.module.css'
import t from './Tools.module.css'
import s from './CvBuilder.module.css'

const EMPTY = { template: 'classic', name: '', headline: '', location: '', email: '', phone: '', link: '', profile: '', experience: [], education: [], skills: '', extras: [] }
const job = () => ({ id: uid(), title: '', org: '', place: '', start: '', end: '', bullets: '' })
const course = () => ({ id: uid(), course: '', place: '', start: '', end: '', detail: '' })
const extra = (heading = '') => ({ id: uid(), heading, text: '' })

const EXAMPLE = {
  template: 'classic', name: 'Sam Taylor', headline: 'Customer service assistant looking for a first office role', location: 'Leeds', email: 'sam.taylor@example.com', phone: '07700 900123', link: '',
  profile: 'Friendly and reliable team member with two years of part-time retail experience. Calm with busy queues and difficult questions, quick to learn new systems, and keen to build a career in an office team.',
  experience: [
    { id: 'e1', title: 'Sales assistant (part time)', org: 'High street clothing shop', place: 'Leeds', start: 'Sep 2024', end: 'Present', bullets: 'Serve up to 150 customers a day on the tills and fitting rooms\nTrained four new starters on the till system and returns process\nSet up a weekly stock check that cut missing sizes on the shop floor' },
    { id: 'e2', title: 'Volunteer', org: 'Local food bank', place: 'Leeds', start: 'Jan 2024', end: 'Aug 2024', bullets: 'Sorted and packed donations for around 60 families a week\nKept the donations spreadsheet up to date' },
  ],
  education: [{ id: 'd1', course: 'A levels: Business (B), English Language (B), Psychology (C)', place: 'City sixth form college', start: '2022', end: '2024', detail: '' }],
  skills: 'Customer service, Cash handling, Microsoft Excel and Word, Team training, Stock control, Clear written English',
  extras: [{ id: 'x1', heading: 'Interests', text: 'Five-a-side football (team captain), baking, and saving up to travel around Scotland.' }],
}

const TIPS = {
  details: 'Only name, town, email and phone. Leave out your photo, date of birth, full address and marital status: UK employers do not need them.',
  profile: 'Three or four lines: who you are, what you are good at, and the kind of role you want. Match it to each job.',
  experience: 'Newest first. Start each point with a doing word (served, built, trained) and add a number where you can. Part-time jobs and volunteering count.',
  education: 'Newest first. Your highest qualifications are enough; group GCSEs into one line, like "8 GCSEs grades 9 to 5, including English and maths".',
  skills: 'Separate with commas. Pick skills the job advert asks for, and back them up in your experience.',
  extras: 'Optional: volunteering, achievements, languages, a driving licence or interests that show something about you.',
}

const lines = (txt) => txt.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
const dates = (a, b) => [a, b].filter(Boolean).join(' to ')

function Field({ label, value, onChange, as = 'input', hint, ...rest }) {
  const id = useId()
  const C = as
  return (
    <div className={ui.field}>
      <label htmlFor={id} className={ui.label}>{label}</label>
      <C id={id} className={`${ui.input} ${as === 'textarea' ? s.area : ''}`} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      {hint && <span className={ui.hint}>{hint}</span>}
    </div>
  )
}

function Block({ title, tip, children, open = true }) {
  return (
    <details className={s.block} open={open}>
      <summary className={s.blockHead}>{title}</summary>
      <div className={s.blockBody}>
        <p className={s.tip}>{tip}</p>
        {children}
      </div>
    </details>
  )
}

function ListControls({ i, n, onMove, onRemove, what }) {
  return (
    <div className={s.listCtl}>
      <button type="button" className={t.iconBtn} disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Move ${what} up`}>↑</button>
      <button type="button" className={t.iconBtn} disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Move ${what} down`}>↓</button>
      <button type="button" className={`${t.iconBtn} ${t.danger}`} onClick={onRemove} aria-label={`Remove ${what}`}>Remove</button>
    </div>
  )
}

function CvPaper({ cv }) {
  const contact = [cv.location, cv.email, cv.phone, cv.link].filter(Boolean)
  const skills = cv.skills.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)
  const hasAny = cv.name || cv.profile || cv.experience.length || cv.education.length || skills.length
  return (
    <article className={`${s.paper} ${s[cv.template] || ''}`} aria-label="CV preview">
      {!hasAny && <p className={s.placeholder}>Your CV appears here as you type.</p>}
      {(cv.name || contact.length > 0) && (
        <header className={s.cvHead}>
          {cv.name && <h2 className={s.cvName}>{cv.name}</h2>}
          {cv.headline && <p className={s.cvHeadline}>{cv.headline}</p>}
          {contact.length > 0 && <p className={s.cvContact}>{contact.join('  ·  ')}</p>}
        </header>
      )}
      {cv.profile.trim() && (
        <section className={s.cvSection}><h3>Profile</h3><p>{cv.profile}</p></section>
      )}
      {cv.experience.some((e) => e.title || e.org) && (
        <section className={s.cvSection}>
          <h3>Experience</h3>
          {cv.experience.filter((e) => e.title || e.org).map((e) => (
            <div key={e.id} className={s.cvItem}>
              <div className={s.cvItemHead}><b>{[e.title, e.org].filter(Boolean).join(', ')}</b><span>{dates(e.start, e.end)}</span></div>
              {e.place && <p className={s.cvPlace}>{e.place}</p>}
              {lines(e.bullets).length > 0 && <ul>{lines(e.bullets).map((b, i) => <li key={i}>{b}</li>)}</ul>}
            </div>
          ))}
        </section>
      )}
      {cv.education.some((e) => e.course || e.place) && (
        <section className={s.cvSection}>
          <h3>Education</h3>
          {cv.education.filter((e) => e.course || e.place).map((e) => (
            <div key={e.id} className={s.cvItem}>
              <div className={s.cvItemHead}><b>{e.course}</b><span>{dates(e.start, e.end)}</span></div>
              {e.place && <p className={s.cvPlace}>{e.place}</p>}
              {e.detail && <p>{e.detail}</p>}
            </div>
          ))}
        </section>
      )}
      {skills.length > 0 && (
        <section className={s.cvSection}><h3>Skills</h3><p className={s.skills}>{skills.map((k) => <span key={k}>{k}</span>)}</p></section>
      )}
      {cv.extras.filter((x) => x.heading || x.text).map((x) => (
        <section key={x.id} className={s.cvSection}><h3>{x.heading || 'More about me'}</h3><p>{x.text}</p></section>
      ))}
    </article>
  )
}

function plainText(cv) {
  const out = [cv.name, cv.headline, [cv.location, cv.email, cv.phone, cv.link].filter(Boolean).join(' | '), '']
  if (cv.profile) out.push('PROFILE', cv.profile, '')
  if (cv.experience.length) { out.push('EXPERIENCE'); cv.experience.forEach((e) => { out.push([e.title, e.org].filter(Boolean).join(', ') + (dates(e.start, e.end) ? ` (${dates(e.start, e.end)})` : '')); lines(e.bullets).forEach((b) => out.push('- ' + b)); out.push('') }) }
  if (cv.education.length) { out.push('EDUCATION'); cv.education.forEach((e) => { out.push([e.course, e.place].filter(Boolean).join(', ') + (dates(e.start, e.end) ? ` (${dates(e.start, e.end)})` : '')); if (e.detail) out.push(e.detail); out.push('') }) }
  if (cv.skills) out.push('SKILLS', cv.skills, '')
  cv.extras.forEach((x) => { if (x.heading || x.text) out.push((x.heading || 'More about me').toUpperCase(), x.text, '') })
  return out.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n').trim()
}

export default function CvBuilder() {
  const [cv, setCv] = useStoredState('ww.cv', EMPTY)
  const [tab, setTab] = useState('edit')
  const [note, setNote] = useState('')
  const [clearing, setClearing] = useState(false)
  const set = (k) => (v) => setCv((o) => ({ ...o, [k]: v }))
  const setItem = (list, id, k) => (v) => setCv((o) => ({ ...o, [list]: o[list].map((x) => (x.id === id ? { ...x, [k]: v } : x)) }))
  const addItem = (list, make) => setCv((o) => ({ ...o, [list]: [...o[list], make()] }))
  const removeItem = (list, id) => setCv((o) => ({ ...o, [list]: o[list].filter((x) => x.id !== id) }))
  const moveItem = (list, i, d) => setCv((o) => { const a = [...o[list]]; [a[i], a[i + d]] = [a[i + d], a[i]]; return { ...o, [list]: a } })
  const copyText = async () => {
    try { await navigator.clipboard.writeText(plainText(cv)); setNote('Copied. Paste it into an application form.') } catch { setNote('Your browser blocked copying. Select the preview text and copy it instead.') }
  }

  return (
    <ToolLayout title="CV builder" accent="#E8553D" wide lead="Fill in each section and watch your CV take shape. When it looks right, print it or save it as a PDF.">
      <div className={s.actions}>
        <button type="button" className={`${ui.button} ${ui.signal}`} onClick={() => window.print()}>Print or save as PDF</button>
        <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={copyText}>Copy as plain text</button>
        <div className={t.chips} role="group" aria-label="Layout">
          {[['classic', 'Classic'], ['modern', 'Modern']].map(([k, l]) => <button key={k} type="button" className={t.chip} aria-pressed={cv.template === k} onClick={() => set('template')(k)}>{l} layout</button>)}
        </div>
      </div>
      <p className={t.small} role="status" aria-live="polite">{note || 'To save a PDF, choose "Save as PDF" as the printer.'}</p>

      <div className={s.tabs} role="tablist" aria-label="View">
        <button type="button" role="tab" aria-selected={tab === 'edit'} className={t.chip} aria-pressed={tab === 'edit'} onClick={() => setTab('edit')}>Edit</button>
        <button type="button" role="tab" aria-selected={tab === 'preview'} className={t.chip} aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
      </div>

      <div className={s.layout}>
        <div className={`${s.editor} ${tab === 'preview' ? s.hideSmall : ''}`}>
          <Block title="Your details" tip={TIPS.details}>
            <Field label="Full name" value={cv.name} onChange={set('name')} autoComplete="name" />
            <Field label="Headline (optional)" value={cv.headline} onChange={set('headline')} placeholder="e.g. Business graduate looking for a marketing role" />
            <div className={t.row}>
              <Field label="Town or city" value={cv.location} onChange={set('location')} autoComplete="address-level2" />
              <Field label="Phone" value={cv.phone} onChange={set('phone')} type="tel" autoComplete="tel" />
            </div>
            <div className={t.row}>
              <Field label="Email" value={cv.email} onChange={set('email')} type="email" autoComplete="email" />
              <Field label="Link (optional)" value={cv.link} onChange={set('link')} placeholder="LinkedIn or portfolio" />
            </div>
          </Block>

          <Block title="Profile" tip={TIPS.profile}>
            <Field label="About you" as="textarea" rows={4} value={cv.profile} onChange={set('profile')} hint={`${cv.profile.trim() ? cv.profile.trim().split(/\s+/).length : 0} words. Aim for 40 to 80.`} />
          </Block>

          <Block title="Experience" tip={TIPS.experience}>
            {cv.experience.map((e, i) => (
              <fieldset key={e.id} className={s.item}>
                <legend className={s.itemLegend}>{e.title || `Role ${i + 1}`}</legend>
                <div className={t.row}>
                  <Field label="Job title" value={e.title} onChange={setItem('experience', e.id, 'title')} />
                  <Field label="Employer" value={e.org} onChange={setItem('experience', e.id, 'org')} />
                </div>
                <div className={t.row}>
                  <Field label="Town" value={e.place} onChange={setItem('experience', e.id, 'place')} />
                  <Field label="From" value={e.start} onChange={setItem('experience', e.id, 'start')} placeholder="e.g. Sep 2024" />
                  <Field label="To" value={e.end} onChange={setItem('experience', e.id, 'end')} placeholder="e.g. Present" />
                </div>
                <Field label="What you did" as="textarea" rows={4} value={e.bullets} onChange={setItem('experience', e.id, 'bullets')} hint="One point per line." />
                <ListControls i={i} n={cv.experience.length} what={e.title || 'this role'} onMove={(d) => moveItem('experience', i, d)} onRemove={() => removeItem('experience', e.id)} />
              </fieldset>
            ))}
            <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => addItem('experience', job)}>+ Add a role</button>
          </Block>

          <Block title="Education" tip={TIPS.education}>
            {cv.education.map((e, i) => (
              <fieldset key={e.id} className={s.item}>
                <legend className={s.itemLegend}>{e.course || `Qualification ${i + 1}`}</legend>
                <Field label="Course or qualifications" value={e.course} onChange={setItem('education', e.id, 'course')} placeholder="e.g. BSc Computer Science (2:1)" />
                <div className={t.row}>
                  <Field label="School, college or university" value={e.place} onChange={setItem('education', e.id, 'place')} />
                  <Field label="From" value={e.start} onChange={setItem('education', e.id, 'start')} />
                  <Field label="To" value={e.end} onChange={setItem('education', e.id, 'end')} />
                </div>
                <Field label="Details (optional)" value={e.detail} onChange={setItem('education', e.id, 'detail')} placeholder="A project, award or relevant module" />
                <ListControls i={i} n={cv.education.length} what={e.course || 'this qualification'} onMove={(d) => moveItem('education', i, d)} onRemove={() => removeItem('education', e.id)} />
              </fieldset>
            ))}
            <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => addItem('education', course)}>+ Add education</button>
          </Block>

          <Block title="Skills" tip={TIPS.skills}>
            <Field label="Skills" as="textarea" rows={3} value={cv.skills} onChange={set('skills')} placeholder="e.g. Customer service, Excel, Team leading" />
          </Block>

          <Block title="Anything else" tip={TIPS.extras} open={cv.extras.length > 0}>
            {cv.extras.map((x, i) => (
              <fieldset key={x.id} className={s.item}>
                <legend className={s.itemLegend}>{x.heading || `Section ${i + 1}`}</legend>
                <Field label="Heading" value={x.heading} onChange={setItem('extras', x.id, 'heading')} placeholder="e.g. Volunteering" />
                <Field label="Text" as="textarea" rows={3} value={x.text} onChange={setItem('extras', x.id, 'text')} />
                <ListControls i={i} n={cv.extras.length} what={x.heading || 'this section'} onMove={(d) => moveItem('extras', i, d)} onRemove={() => removeItem('extras', x.id)} />
              </fieldset>
            ))}
            <div className={t.chips}>
              {['Volunteering', 'Achievements', 'Languages', 'Interests'].map((h) => (
                <button key={h} type="button" className={t.chip} onClick={() => addItem('extras', () => extra(h))}>+ {h}</button>
              ))}
            </div>
          </Block>

          <div className={s.resetRow}>
            <button type="button" className={ui.linkButton} onClick={() => setCv(EXAMPLE)}>Fill with an example</button>
            {clearing ? (
              <>
                <button type="button" className={`${t.iconBtn} ${t.danger}`} onClick={() => { setCv(EMPTY); setClearing(false) }}>Yes, start again</button>
                <button type="button" className={t.iconBtn} onClick={() => setClearing(false)}>Cancel</button>
              </>
            ) : <button type="button" className={ui.linkButton} onClick={() => setClearing(true)}>Start again</button>}
          </div>
        </div>

        <div className={`${s.previewCol} ${tab === 'edit' ? s.hideSmall : ''}`}>
          <div className={s.previewWrap}><CvPaper cv={cv} /></div>
        </div>
      </div>
      {/* a copy of the CV straight under <body>, the only thing shown when printing */}
      {createPortal(<div className={s.printRoot}><CvPaper cv={cv} /></div>, document.body)}
    </ToolLayout>
  )
}
