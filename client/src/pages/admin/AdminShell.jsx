import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import s from './Admin.module.css'

const TABS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/listings', label: 'Listings' },
  { to: '/admin/listings/new', label: 'Post a listing', end: true },
  { to: '/admin/blog', label: 'Blog' },
  { to: '/admin/calendar', label: 'Calendar' },
  { to: '/admin/team', label: 'Admins' },
  { to: '/admin/account', label: 'Account' },
]

/** Title, tabs and the admin check shared by every dashboard page. */
export default function AdminShell({ title, actions, children }) {
  const { user } = useAuth()
  if (user?.role !== 'admin') {
    return (
      <div className={s.page}>
        <h1 className={s.title}>Admins only</h1>
        <p>This account can't use the dashboard.</p>
      </div>
    )
  }
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>{title}</h1>
        {actions}
      </header>
      <nav className={s.tabs} aria-label="Dashboard">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `${s.tab} ${isActive ? s.tabActive : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      {children}
    </div>
  )
}
