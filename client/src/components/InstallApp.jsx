import { useEffect, useState } from 'react'
import s from './InstallApp.module.css'

// Chrome/Edge/Android fire 'beforeinstallprompt' once the site can be installed.
// Keep it here so the button can open the install dialog later.
let deferredPrompt = null
const listeners = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    listeners.forEach((fn) => fn())
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((fn) => fn())
  })
}

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function isIos() {
  const ua = window.navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

function useInstall() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const fn = () => setTick((t) => t + 1)
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [])
  if (typeof window === 'undefined' || isStandalone()) return { mode: 'none' }
  if (deferredPrompt) return { mode: 'prompt' }
  if (isIos()) return { mode: 'ios' }
  return { mode: 'none' }
}

/**
 * "Install the app" button. Shows only where installing is possible:
 * Android/desktop Chrome get the real install dialog; iPhone gets the Add to Home Screen steps.
 * Hidden once WiseWorld is already running as an installed app.
 */
export default function InstallApp({ className, label = 'Install the app' }) {
  const { mode } = useInstall()
  const [showTip, setShowTip] = useState(false)
  if (mode === 'none') return null

  async function handleClick() {
    if (mode === 'prompt' && deferredPrompt) {
      deferredPrompt.prompt()
      await deferredPrompt.userChoice.catch(() => null)
      deferredPrompt = null
      listeners.forEach((fn) => fn())
    } else {
      setShowTip((v) => !v)
    }
  }

  return (
    <span className={s.wrap}>
      <button type="button" className={className || s.button} onClick={handleClick} aria-expanded={mode === 'ios' ? showTip : undefined}>
        {label}
      </button>
      {mode === 'ios' && showTip && (
        <span className={s.tip} role="note">
          In Safari, tap the Share button <ShareIcon />, then <strong>Add to Home Screen</strong>.
        </span>
      )}
    </span>
  )
}

function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Share" role="img" style={{ verticalAlign: '-2px' }}>
      <path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" />
    </svg>
  )
}
