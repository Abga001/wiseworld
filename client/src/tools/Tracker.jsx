// Application tracker: applications by stage, with deadlines, notes, calendar reminders and backups.
import { useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ToolLayout from './ToolLayout.jsx'
import { download, useStoredState } from './lib/storage.js'
import { KEY, STAGES, TYPES, blank, daysTo, deadlineLabel, fromBackup, toCsv, toIcs } from './lib/tracker.js'
import ui from '../styles/ui.module.css'
import t from './Tools.module.css'
import s from './Tracker.module.css'

const typeLabel = (k) => TYPES.find(([id]) => id === k)?.[1] || ''
const safeLink = (url) => /^https?:\/\//i.test(url) ? url : url ? 'https://' + url : ''

function EntryForm({ initial, onSave, onCancel }) {
  const [a, setA] = useState(initial)
  const [err, setErr] = useState('')
  const id = useId()
  const set = (k) => (e) => setA((o) => ({ ...o, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (!a.role.trim()) { setErr('Add the role or job title.'); return }
    onSave({ ...a, role: a.role.trim(), org: a.org.trim(), updated: Date.now() })
  }
  const F = ({ k, label, type = 'text', hint, ...rest }) => (
    <div className={ui.field}>
      <label htmlFor={`${id}-${k}`} className={ui.label}>{label}</label>
      <input id={`${id}-${k}`} className={ui.input} type={type} value={a[k]} onChange={set(k)} {...rest} />
      {hint && <span className={ui.hint}>{hint}</span>}
    </div>
  )
  return (
    <form className={`${t.panel} ${s.form}`} onSubmit={submit} aria-label={initial.role ? 'Edit application' : 'Add an application'}>
      <h2 className={t.sectionTitle}>{initial.role ? 'Edit application' : 'Add an application'}</h2>
      <div className={t.row}>
        <div className={ui.field}>
          <label htmlFor={`${id}-role`} className={ui.label}>Role</label>
          <input id={`${id}-role`} className={`${ui.input} ${err ? ui.inputError : ''}`} value={a.role} onChange={(e) => { setErr(''); set('role')(e) }}
            placeholder="e.g. Trainee nurse" aria-invalid={err ? 'true' : undefined} aria-describedby={err ? `${id}-err` : undefined} autoFocus />
          {err && <span id={`${id}-err`} className={ui.error}>{err}</span>}
        </div>
        {F({ k: 'org', label: 'Organisation', placeholder: 'e.g. NHS trust or company' })}
      </div>
      <div className={t.row}>
        <div className={ui.field}>
          <label htmlFor={`${id}-type`} className={ui.label}>Type</label>
          <select id={`${id}-type`} className={ui.input} value={a.type} onChange={set('type')}>
            {TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div className={ui.field}>
          <label htmlFor={`${id}-stage`} className={ui.label}>Stage</label>
          <select id={`${id}-stage`} className={ui.input} value={a.stage} onChange={set('stage')}>
            {STAGES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
          </select>
        </div>
        {F({ k: 'deadline', label: 'Deadline', type: 'date' })}
      </div>
      <div className={t.row}>
        {F({ k: 'link', label: 'Link to the advert', type: 'url', placeholder: 'https://', inputMode: 'url' })}
        {F({ k: 'pay', label: 'Pay', placeholder: 'e.g. £24,000' })}
      </div>
      <div className={ui.field}>
        <label htmlFor={`${id}-notes`} className={ui.label}>Notes</label>
        <textarea id={`${id}-notes`} className={`${ui.input} ${s.notes}`} value={a.notes} onChange={set('notes')}
          placeholder="Contact name, interview date, what to prepare…" rows={3} />
      </div>
      <div className={s.formActions}>
        <button type="submit" className={ui.button}>Save</button>
        <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function Card({ a, onEdit, onMove, onDelete }) {
  const [confirm, setConfirm] = useState(false)
  const n = daysTo(a.deadline)
  const urgent = n !== null && n >= 0 && n <= 7 && (a.stage === 'saved')
  const passed = n !== null && n < 0 && a.stage === 'saved'
  const link = safeLink(a.link)
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.role}>{link ? <a href={link} target="_blank" rel="noopener noreferrer">{a.role}</a> : a.role}</h3>
        {a.org && <p className={s.org}>{a.org}</p>}
      </div>
      <p className={s.meta}>
        <span>{typeLabel(a.type)}</span>
        {a.pay && <span>{a.pay}</span>}
        {a.deadline && <span className={urgent ? s.urgent : passed ? s.passed : ''}>{deadlineLabel(a.deadline)}</span>}
      </p>
      {a.notes && <p className={s.cardNotes}>{a.notes}</p>}
      <div className={s.cardActions}>
        <label className={t.visuallyHidden} htmlFor={`move-${a.id}`}>Stage for {a.role}</label>
        <select id={`move-${a.id}`} className={s.move} value={a.stage} onChange={(e) => onMove(e.target.value)}>
          {STAGES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
        </select>
        <button type="button" className={t.iconBtn} onClick={onEdit} aria-label={`Edit ${a.role}`}>Edit</button>
        {a.deadline && n !== null && n >= 0 && (
          <button type="button" className={t.iconBtn} onClick={() => download(`deadline-${a.role.replace(/\W+/g, '-').toLowerCase()}.ics`, toIcs(a), 'text/calendar')}
            aria-label={`Add the ${a.role} deadline to your calendar`} title="Add to calendar">Remind me</button>
        )}
        {confirm ? (
          <>
            <button type="button" className={`${t.iconBtn} ${t.danger}`} onClick={onDelete}>Delete</button>
            <button type="button" className={t.iconBtn} onClick={() => setConfirm(false)}>Keep</button>
          </>
        ) : (
          <button type="button" className={t.iconBtn} onClick={() => setConfirm(true)} aria-label={`Remove ${a.role}`}>Remove</button>
        )}
      </div>
    </li>
  )
}

export default function Tracker() {
  const [list, setList] = useStoredState(KEY, [])
  const [editing, setEditing] = useState(null)
  const [msg, setMsg] = useState('')
  const [clearing, setClearing] = useState(false)
  const file = useRef(null)
  const top = useRef(null)

  const byStage = useMemo(() => {
    const m = Object.fromEntries(STAGES.map((st) => [st.id, []]))
    for (const a of list) (m[a.stage] || m.saved).push(a)
    // soonest deadline first, undated at the end
    for (const k in m) m[k].sort((x, y) => (x.deadline || '9999') .localeCompare(y.deadline || '9999'))
    return m
  }, [list])
  const soon = list.filter((a) => a.stage === 'saved' && a.deadline && daysTo(a.deadline) >= 0 && daysTo(a.deadline) <= 7)

  const startEdit = (a) => { setEditing(a); setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0) }
  const saveEntry = (a) => {
    setList((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [a, ...l]))
    setEditing(null); setMsg(`Saved ${a.role}.`)
  }
  const move = (id, stage) => setList((l) => l.map((x) => (x.id === id ? { ...x, stage, updated: Date.now() } : x)))
  const remove = (id) => setList((l) => l.filter((x) => x.id !== id))
  const restore = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    try {
      const items = fromBackup(await f.text())
      setList((l) => { const ids = new Set(l.map((x) => x.id)); return [...items.filter((x) => !ids.has(x.id)), ...l] })
      setMsg(`Restored ${items.length} application${items.length === 1 ? '' : 's'}.`)
    } catch { setMsg('That file is not a WiseWorld tracker backup.') }
  }
  const stamp = () => new Date().toISOString().slice(0, 10)

  return (
    <ToolLayout title="Application tracker" accent="#2B5FB4" wide
      lead="Keep every application in one place: what you want to apply for, where you are up to, and which deadlines are coming up.">
      <div ref={top} className={s.toolbar}>
        <button type="button" className={`${ui.button} ${ui.signal}`} onClick={() => startEdit(blank())}>+ Add an application</button>
        <div className={s.counts} aria-label="Applications by stage">
          {STAGES.map((st) => <span key={st.id}><b>{byStage[st.id].length}</b> {st.label}</span>)}
        </div>
      </div>
      <p className={t.visuallyHidden} role="status" aria-live="polite">{msg}</p>

      {editing && <EntryForm key={editing.id} initial={editing} onSave={saveEntry} onCancel={() => setEditing(null)} />}

      {soon.length > 0 && (
        <p className={`${ui.alert} ${s.soon}`}>
          <b>Coming up:</b> {soon.map((a) => `${a.role}${a.org ? ' (' + a.org + ')' : ''}, ${deadlineLabel(a.deadline).toLowerCase()}`).join(' · ')}
        </p>
      )}

      {list.length === 0 && !editing ? (
        <div className={`${t.panel} ${s.empty}`}>
          <h2 className={t.sectionTitle}>Nothing here yet</h2>
          <p>Add a role you want to apply for, or press <b>Save to my tracker</b> on any listing in <Link to="/opportunities">opportunities</Link>.</p>
          <p className={t.small}>Tip: aim to apply a few days before the deadline. Some schemes close early when they get enough applications.</p>
        </div>
      ) : (
        <div className={s.board}>
          {STAGES.map((st) => (
            <section key={st.id} className={s.column} aria-labelledby={`col-${st.id}`}>
              <h2 id={`col-${st.id}`} className={s.colTitle} style={{ background: st.colour }}>
                {st.label} <span className={s.colCount}>{byStage[st.id].length}</span>
              </h2>
              {byStage[st.id].length ? (
                <ul className={s.cards}>
                  {byStage[st.id].map((a) => (
                    <Card key={a.id} a={a} onEdit={() => startEdit(a)} onMove={(stage) => move(a.id, stage)} onDelete={() => remove(a.id)} />
                  ))}
                </ul>
              ) : <p className={s.none}>None</p>}
            </section>
          ))}
        </div>
      )}

      <section className={s.backup} aria-label="Export and backup">
        <h2 className={t.sectionTitle}>Keep a copy</h2>
        <p className={t.small}>Your tracker lives in this browser. Download a backup to move it to another device, or a spreadsheet to share it.</p>
        <div className={s.formActions}>
          <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={!list.length} onClick={() => download(`wiseworld-applications-${stamp()}.csv`, toCsv(list), 'text/csv')}>Spreadsheet (CSV)</button>
          <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={!list.length} onClick={() => download(`wiseworld-tracker-backup-${stamp()}.json`, JSON.stringify({ app: 'wiseworld-tracker', version: 1, applications: list }, null, 2), 'application/json')}>Download backup</button>
          <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => file.current?.click()}>Restore a backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} />
          {list.length > 0 && (clearing ? (
            <>
              <button type="button" className={`${ui.button} ${ui.secondary} ${t.danger}`} onClick={() => { setList([]); setClearing(false); setMsg('Tracker cleared.') }}>Yes, delete everything</button>
              <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => setClearing(false)}>Cancel</button>
            </>
          ) : (
            <button type="button" className={ui.linkButton} onClick={() => setClearing(true)}>Clear tracker</button>
          ))}
        </div>
      </section>
    </ToolLayout>
  )
}
