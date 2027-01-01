import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { APP_NAME, CONTACT_EMAIL } from '../config'
import Logo from './Logo'
import InstallApp from './InstallApp'
import s from './AppShell.module.css'

export const CATEGORIES = [
  { to: '/opportunities?type=work_experience', label: 'Work experience' },
  { to: '/opportunities?type=internship', label: 'Internships' },
  { to: '/opportunities?type=placement', label: 'Placements' },
  { to: '/opportunities?type=scheme', label: 'Graduate schemes' },
  { to: '/opportunities?type=job', label: 'Jobs' },
  { to: '/opportunities?visa=1', label: 'Visa sponsorship' },
]

function SearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5.5 5.5" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  )
}

export default function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [q, setQ] = useState('')
  const closeRef = useRef(null)
  const menuButtonRef = useRef(null)
  const headerRef = useRef(null)

  // Share the sticky header's height (--header-h) so sticky panels on tool pages sit below it.
  useEffect(() => {
    const el = headerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', el.offsetHeight + 'px'))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Close the menu whenever the page changes.
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!menuOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    const opener = menuButtonRef.current
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      opener?.focus()
    }
  }, [menuOpen])

  async function handleLogout() {
    setMenuOpen(false)
    await logout()
    navigate('/')
  }

  function handleSearch(e) {
    e.preventDefault()
    navigate(q.trim() ? `/opportunities?q=${encodeURIComponent(q.trim())}` : '/opportunities')
  }

  const currentUrl = location.pathname + location.search

  return (
    <>
      <p className={`${s.notice} caps`}>
        Free for everyone. No account needed.
      </p>

      <header ref={headerRef} className={s.header}>
        <div className={s.bar}>
          <Link to="/" className={s.brand} aria-label={`${APP_NAME} home`}>
            <Logo size={30} />
          </Link>
          <div className={s.topLinks}>
            <NavLink to="/play" className={`${s.topLink} caps`}>
              Play
            </NavLink>
            <NavLink to="/tools" className={`${s.topLink} caps`}>
              Tools
            </NavLink>
            <NavLink to="/calendar" className={`${s.topLink} caps`}>
              Calendar
            </NavLink>
            <NavLink to="/guides" className={`${s.topLink} caps`}>
              Guides
            </NavLink>
            <NavLink to="/blog" className={`${s.topLink} caps`}>
              Blog
            </NavLink>
            {user && (
              <button type="button" className={`${s.topLink} caps`} onClick={handleLogout}>
                Log out
              </button>
            )}
          </div>
          <button
            ref={menuButtonRef}
            type="button"
            className={s.iconButton}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon />
          </button>
        </div>

        <div className={s.searchRow}>
          <form className={s.searchForm} onSubmit={handleSearch} role="search">
            <SearchIcon />
            <label htmlFor="site-search" className="visually-hidden">
              Search opportunities
            </label>
            <input
              id="site-search"
              className={s.searchInput}
              placeholder="What are you looking for?"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
            />
          </form>
        </div>

        <nav className={s.strip} aria-label="Opportunity types">
          <div className={s.stripInner}>
            <Link to="/play" className={`${s.stripLink} caps ${location.pathname.startsWith('/play') ? s.stripActive : ''}`}>
              Play
            </Link>
            <Link to="/tools" className={`${s.stripLink} caps ${location.pathname.startsWith('/tools') ? s.stripActive : ''}`}>
              Tools
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c.to} to={c.to} className={`${s.stripLink} caps ${currentUrl === c.to ? s.stripActive : ''}`}>
                {c.label}
              </Link>
            ))}
            <Link to="/calendar" className={`${s.stripLink} caps ${location.pathname === '/calendar' ? s.stripActive : ''}`}>
              Deadline calendar
            </Link>
            <Link to="/guides" className={`${s.stripLink} caps ${location.pathname.startsWith('/guides') ? s.stripActive : ''}`}>
              Guides
            </Link>
            <Link to="/blog" className={`${s.stripLink} caps ${location.pathname.startsWith('/blog') ? s.stripActive : ''}`}>
              Blog
            </Link>
          </div>
        </nav>
      </header>

      <main className={s.main}>
        <Outlet />
      </main>

      <footer className={s.footer}>
        <div className={`${s.footerInner} caps`}>
          <span>{APP_NAME}</span>
          <span>Work experience · Internships · Schemes · Employment</span>
          <span>
            Never pay to apply for a job · <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </span>
          <span className={s.footerInstall}>
            <InstallApp />
          </span>
        </div>
      </footer>

      <div className={s.bottomBar}>
        <button type="button" className={s.bottomLink} onClick={() => setMenuOpen(true)} aria-expanded={menuOpen}>
          Menu
        </button>
        <Link to="/calendar" className={s.bottomLink}>
          Calendar
        </Link>
      </div>

      {menuOpen && (
        <div className={s.overlay} role="dialog" aria-modal="true" aria-label="Menu">
          <div className={s.overlayTop}>
            <span style={{ filter: 'invert(1)' }}>
              <Logo size={24} />
            </span>
            <button ref={closeRef} type="button" className={`${s.iconButton} ${s.overlayClose}`} aria-label="Close menu" onClick={() => setMenuOpen(false)}>
              <CloseIcon />
            </button>
          </div>
          <nav className={s.overlayNav} aria-label="Menu">
            <Link to="/" className={s.overlayLink}>
              Home
            </Link>
            <Link to="/play" className={s.overlayLink}>
              Play
            </Link>
            <Link to="/tools" className={s.overlayLink}>
              Tools
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c.to} to={c.to} className={s.overlayLink}>
                {c.label}
              </Link>
            ))}
            <Link to="/calendar" className={s.overlayLink}>
              Calendar
            </Link>
            <Link to="/guides" className={s.overlayLink}>
              Guides
            </Link>
            <Link to="/blog" className={s.overlayLink}>
              Blog
            </Link>
            <InstallApp className={s.overlayLink} />
            {user?.role === 'admin' && (
              <Link to="/admin" className={s.overlayLink}>
                Dashboard
              </Link>
            )}
            {user && (
              <button type="button" className={s.overlayLink} onClick={handleLogout}>
                Log out
              </button>
            )}
          </nav>
        </div>
      )}
    </>
  )
}
