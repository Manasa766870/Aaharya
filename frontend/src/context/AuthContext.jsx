import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem('aaharya_auth')
    return saved ? JSON.parse(saved) : null
  })

  const login = (value) => {
    localStorage.setItem('aaharya_auth', JSON.stringify(value))
    setAuth(value)
  }
  const logout = () => {
    localStorage.removeItem('aaharya_auth')
    setAuth(null)
  }
  const value = useMemo(() => ({ auth, login, logout }), [auth])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}