import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { TYPE_LABELS } from '../../config'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const SOURCE_LABELS = { nhs: 'NHS Jobs', reed: 'Reed', adzuna: 'Adzuna', wiseworld: 'Posted by you', employer: 'Employers' }

function sum(obj = {}) {
  return Object.values(obj).reduce((a, b) => a + (Number(b) || 0), 0)
}

function ago(value) {
  if (!value) return 'never'
  const hours = Math.round((Date.now() - new Date(value).getTime()) / 36e5)
  if (hours < 1) return 'within the hour'
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  return `${Math.round(hours / 24)} days ago`
}

export default function AdminHome() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api('/admin/overview').then(setData).catch(setError)
  }, [])

  return (
    <AdminShell
      title="Dashboard"
      actions={
        <Link to="/admin/listings/new" className={ui.button}>
          Post a listing
        </Link>
      }
    >
      {error && (
        <div className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error.message}
        </div>
      )}
      {!data && !error && <p role="status">Loading…</p>}
      {data && (
        <>
          <div className={s.stats}>
            <div className={s.stat}>
              <span className={s.statNumber}>{sum(data.live.bySource).toLocaleString()}</span>
              <span className={s.statLabel}>Live listings</span>
            </div>
            <div className={s.stat}>
              <span className={s.statNumber}>{(data.live.bySource.wiseworld || 0).toLocaleString()}</span>
              <span className={s.statLabel}>Posted by you, live</span>
            </div>
            <div className={s.stat}>
              <span className={s.statNumber}>{data.editedCount.toLocaleString()}</span>
              <span className={s.statLabel}>Imported listings you've edited or hidden</span>
            </div>
            <div className={s.stat}>
              <span className={s.statNumber}>{sum(data.calendar).toLocaleString()}</span>
              <span className={s.statLabel}>Calendar entries ({data.calendar.draft || 0} drafts)</span>
            </div>
          </div>

          <div className={s.twoCol}>
            <section>
              <h2 className={s.sectionTitle}>Live by source</h2>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th className={s.num}>Live</th>
                    <th>Last import</th>
                  </tr>
                </thead>
                <tbody>
                  {['nhs', 'reed', 'adzuna', 'wiseworld'].map((src) => (
                    <tr key={src}>
                      <td>
                        <Link to={`/admin/listings?source=${src}`}>{SOURCE_LABELS[src]}</Link>
                      </td>
                      <td className={s.num}>{(data.live.bySource[src] || 0).toLocaleString()}</td>
                      <td>{src === 'wiseworld' ? '—' : ago(data.lastImport[src])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section>
              <h2 className={s.sectionTitle}>Live by type</h2>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th className={s.num}>Live</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(TYPE_LABELS).map(([type, label]) => (
                    <tr key={type}>
                      <td>
                        <Link to={`/admin/listings?type=${type}`}>{label}</Link>
                      </td>
                      <td className={s.num}>{(data.live.byType[type] || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>

          <section>
            <h2 className={s.sectionTitle}>Your recent changes</h2>
            {data.recentEdits.length === 0 ? (
              <p className={s.empty}>Nothing yet. Post a listing, or edit or hide one from Listings.</p>
            ) : (
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Status</th>
                    <th>Changed</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentEdits.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link to={`/admin/listings/${o.id}`}>{o.title}</Link>
                      </td>
                      <td>{o.status === 'removed' ? 'Hidden' : o.status === 'closed' ? 'Closed' : 'Live'}</td>
                      <td>{ago(o.adminEditedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </AdminShell>
  )
}
