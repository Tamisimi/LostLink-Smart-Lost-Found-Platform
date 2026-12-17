import { createContext, useContext, useState, type ReactNode } from 'react'
import type { UserSummary } from '@/types/api'

export type { UserSummary }

interface AuthContextValue {
  user: UserSummary | null
  login: (accessToken: string, user: UserSummary) => void
  updateUser: (nextUser: UserSummary) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(() => {
    const saved = localStorage.getItem('lostlink_user')
    return saved ? (JSON.parse(saved) as UserSummary) : null
  })

  const login = (accessToken: string, nextUser: UserSummary) => {
    localStorage.setItem('lostlink_token', accessToken)
    localStorage.setItem('lostlink_user', JSON.stringify(nextUser))
    setUser(nextUser)
  }

  const updateUser = (nextUser: UserSummary) => {
    localStorage.setItem('lostlink_user', JSON.stringify(nextUser))
    setUser(nextUser)
  }

  const logout = () => {
    localStorage.removeItem('lostlink_token')
    localStorage.removeItem('lostlink_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
