// Small helpers for tools that keep their data in this browser only (localStorage).
import { useEffect, useRef, useState } from 'react'

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** useState that is saved to localStorage (debounced) and read back on the next visit. */
export function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => load(key, typeof fallback === 'function' ? fallback() : fallback))
  const timer = useRef(0)
  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(key, value), 250)
    return () => clearTimeout(timer.current)
  }, [key, value])
  // save straight away when the page closes
  useEffect(() => {
    const flush = () => save(key, value)
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [key, value])
  // pick up changes made in another tab (e.g. "Save to my tracker" on a listing)
  useEffect(() => {
    const onStorage = (e) => { if (e.key === key && e.newValue !== null) { try { setValue(JSON.parse(e.newValue)) } catch { /* ignore */ } } }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])
  return [value, setValue]
}

export function useTitle(title) {
  useEffect(() => {
    const prev = document.title
    document.title = title
    return () => { document.title = prev }
  }, [title])
}

/** Download text as a file. */
export function download(filename, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
