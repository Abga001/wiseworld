import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [loading, setLoading] = useState(true)
  // Bumped whenever we learn the user directly (login, verify, reset, logout),
  // so a slower background /me check can't overwrite newer information.
  const version = useRef(0)

  const setUser = useCallback((next) => {
    version.current += 1
    setUserState(next)
    setLoading(false)
  }, [])

  const refresh = useCallback(async () => {
    const started = version.current
    let me = null
    try {
      ;({ user: me } = await api('/auth/me'))
    } catch {
      me = null
    }
    if (version.current === started) {
      setUserState(me)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const login = useCallback(
    async (email, password) => {
      const { user: me } = await api('/auth/login', { method: 'POST', body: { email, password } })
      setUser(me)
      return me
    },
    [setUser]
  )

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
  }, [setUser])

  const value = useMemo(
    () => ({ user, loading, setUser, refresh, login, logout }),
    [user, loading, setUser, refresh, login, logout]
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
