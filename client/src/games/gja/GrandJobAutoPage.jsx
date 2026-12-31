// Grand Job Auto (phase 1 test build): walk or drive down the high street, drop your CV, survive the interview.
// The street runs in Phaser (game/); this page draws the bars, the job card and the touch controls.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createGJAGame } from './game/createGame'
import s from './GrandJobAuto.module.css'

const STORE = 'gja.v1'
const loadRep = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}').reputation || 0 } catch { return 0 } }
const saveRep = (reputation) => { try { localStorage.setItem(STORE, JSON.stringify({ reputation })) } catch { /* private mode */ } }
const track = (event, data = {}) => window.dispatchEvent(new CustomEvent('grandjobauto', { detail: { event, ...data } }))
const cx = (...n) => n.filter(Boolean).join(' ')

const PAD = [
  { dir: 'up', label: 'Up', d: 'M6 15l6-6 6 6', area: 'up' },
  { dir: 'left', label: 'Left', d: 'M15 6l-6 6 6 6', area: 'left' },
  { dir: 'down', label: 'Down', d: 'M6 9l6 6 6-6', area: 'down' },
  { dir: 'right', label: 'Right', d: 'M9 6l6 6-6 6', area: 'right' },
]

export default function GrandJobAutoPage() {
  const containerRef = useRef(null)
  const bridgeRef = useRef(null)
  const [crtOn, setCrtOn] = useState(true)
  const [selectedJob, setSelectedJob] = useState(null)
  const [interviewStep, setInterviewStep] = useState(null) // null, or 0 to 2
  const [calm, setCalm] = useState(70)
  const [reputation, setReputation] = useState(loadRep)
  const [resultMsg, setResultMsg] = useState('')
  const [near, setNear] = useState(null)

  useEffect(() => {
    if (!containerRef.current) return
    const { game, bridge } = createGJAGame(containerRef.current)
    bridgeRef.current = bridge
    const handleOpenJob = (job) => {
      setSelectedJob(job); setInterviewStep(null); setResultMsg(''); setCalm(70)
      bridge.emit('UI_PAUSE', true)
      track('job_card', { job: job.id })
    }
    const handleNear = (label) => setNear(label)
    bridge.on('OPEN_JOB_CARD', handleOpenJob)
    bridge.on('NEAR', handleNear)
    return () => {
      bridge.off('OPEN_JOB_CARD', handleOpenJob)
      bridge.off('NEAR', handleNear)
      game.destroy(true)
      bridgeRef.current = null
    }
  }, [])

  const closeModal = () => {
    setSelectedJob(null); setInterviewStep(null); setResultMsg('')
    bridgeRef.current?.emit('UI_PAUSE', false)
  }

  const handleAnswer = (opt) => {
    const nextCalm = Math.max(0, Math.min(100, calm + opt.calmDelta))
    setCalm(nextCalm)
    if (nextCalm === 0) { setResultMsg('You froze up! Take a breather and try again.'); setInterviewStep(null); return }
    if (interviewStep < selectedJob.interview.length - 1) { setInterviewStep(interviewStep + 1); return }
    const passed = nextCalm >= 50
    if (passed) {
      setReputation((r) => { const n = r + 25; saveRep(n); return n })
      setResultMsg(`Nailed it! +25 Reputation for ${selectedJob.title}.`)
    } else setResultMsg('Close call! Calm meter dipped too low. Give it another shot.')
    track('interview', { job: selectedJob.id, passed, calm: nextCalm })
    setInterviewStep(null)
  }

  const setDir = (patch) => bridgeRef.current?.emit('MOBILE_INPUT', patch)

  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link to="/play" className={s.back} aria-label="Back to all games">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </Link>
        <div className={s.titleBlock}>
          <strong className={s.title}>GRAND JOB AUTO <span className={s.test}>TEST BUILD</span></strong>
          <span className={s.help}>WASD or arrows to move · E or Space to drive or go in</span>
        </div>
        <div className={s.right}>
          <span className={s.rep}>REP <strong>{reputation}</strong></span>
          <button type="button" className={cx(s.crt, crtOn && s.on)} aria-pressed={crtOn} onClick={() => setCrtOn((v) => !v)}>CRT {crtOn ? 'ON' : 'OFF'}</button>
        </div>
      </header>

      <div className={s.stage}>
        <div ref={containerRef} className={s.canvas} />
        {crtOn && <div className={s.scanlines} aria-hidden="true" />}

        {selectedJob && (
          <div className={s.overlay} role="dialog" aria-modal="true" aria-labelledby="gja-job-title">
            <div className={s.card} style={{ borderColor: selectedJob.color }}>
              <div className={s.company} style={{ color: selectedJob.color }}>{selectedJob.company.toUpperCase()}</div>
              <h2 id="gja-job-title" className={s.jobTitle}>{selectedJob.title}</h2>

              {interviewStep !== null && (
                <div className={s.calm}>
                  <div className={s.calmLabel}>Calm Meter: {calm}%</div>
                  <div className={s.calmTrack}><div className={s.calmBar} style={{ width: `${calm}%`, background: calm > 40 ? '#1B7F52' : '#E8553D' }} /></div>
                </div>
              )}

              {resultMsg ? (
                <>
                  <p className={s.result}>{resultMsg}</p>
                  <button type="button" className={cx(s.btn, s.light)} onClick={closeModal} autoFocus>Back to the street</button>
                </>
              ) : interviewStep === null ? (
                <>
                  <p className={s.tip}><strong>CV tip:</strong> {selectedJob.cvHint}</p>
                  <div className={s.row}>
                    <button type="button" className={s.btn} style={{ background: selectedJob.color, color: '#fff' }} onClick={() => setInterviewStep(0)} autoFocus>Drop CV and start the interview</button>
                    <button type="button" className={cx(s.btn, s.dark)} onClick={closeModal}>Close</button>
                  </div>
                </>
              ) : (
                <>
                  <p className={s.question}><strong>Q{interviewStep + 1}/3:</strong> {selectedJob.interview[interviewStep].q}</p>
                  <div className={s.options}>
                    {selectedJob.interview[interviewStep].options.map((opt, idx) => (
                      <button type="button" key={`${interviewStep}-${idx}`} className={s.option} onClick={() => handleAnswer(opt)} autoFocus={idx === 0}>{opt.text}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className={s.controls}>
        <div className={s.pad}>
          {PAD.map((p) => (
            <button
              type="button"
              key={p.dir}
              className={s.padBtn}
              style={{ gridArea: p.area }}
              aria-label={p.label}
              onPointerDown={(e) => { e.preventDefault(); setDir({ [p.dir]: true }) }}
              onPointerUp={() => setDir({ [p.dir]: false })}
              onPointerLeave={() => setDir({ [p.dir]: false })}
              onPointerCancel={() => setDir({ [p.dir]: false })}
              onContextMenu={(e) => e.preventDefault()}
            >
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5"><path d={p.d} /></svg>
            </button>
          ))}
        </div>
        <button type="button" className={s.act} onClick={() => bridgeRef.current?.emit('MOBILE_ACTION')}>
          ACT{near && <span>{near}</span>}
        </button>
      </div>
    </div>
  )
}
