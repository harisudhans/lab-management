import { useCallback, useEffect, useMemo, useState } from 'react'
import AuthContext from './context'
import api from '../lib/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/profile')
    setUser(data.user)
    return data.user
  }, [])

  useEffect(() => {
    let active = true
    api.get('/auth/profile')
      .then(({ data }) => { if (active) setUser(data.user) })
      .catch((error) => {
        if (active && error.response?.status !== 401) console.error('Unable to restore the Findly session:', error)
        if (active) setUser(null)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({ user, setUser, loading, refreshUser }), [user, loading, refreshUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
