import { createContext, useContext, useState, useCallback } from 'react'
import { authAPI } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
  })

  const login = useCallback(async (identifier, password, role) => {
    const payload = { password, role }
    if (role === 'admin') payload.email = identifier
    else payload.username = identifier

    const res = await authAPI.login(payload)
    const nextUser = res.data.user

    localStorage.setItem('token', res.data.access_token)
    localStorage.setItem('user', JSON.stringify(nextUser))
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const res = await authAPI.me()
      const updated = res.data
      localStorage.setItem('user', JSON.stringify(updated))
      setUser(updated)
      return updated
    } catch { return null }
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
