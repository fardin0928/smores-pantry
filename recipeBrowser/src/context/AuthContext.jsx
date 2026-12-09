import { useEffect, useState } from 'react'
import { api, getToken, setToken } from '../api'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) //  id, name, email, bookmarks
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then(setUser)
      .catch((err) => {
        // Invalid Token
        if (err.status === 401) setToken(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const authenticate = async (path, body) => {
    const data = await api(path, { method: 'POST', body })
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const login = (email, password) => authenticate('/auth/login', { email, password })
  const signup = (name, email, password) => authenticate('/auth/signup', { name, email, password })

  // Diet and allergies: { tags: ['vegetarian'], allergies: ['nuts'] }
  const saveDiet = async (diet) => {
    setUser(await api('/auth/me/diet', { method: 'PATCH', body: diet }))
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  // Updates the bookmark, then tells the server (and undoes it if that fails)
  const toggleBookmark = async (recipeId) => {
    if (!user) return
    const before = user.bookmarks
    const saved = before.includes(recipeId)
    const setBookmarks = (ids) => setUser((current) => ({ ...current, bookmarks: ids }))

    setBookmarks(saved ? before.filter((id) => id !== recipeId) : [...before, recipeId])
    try {
      const data = await api(`/bookmarks/${recipeId}`, { method: saved ? 'DELETE' : 'POST' })
      setBookmarks(data.bookmarks)
    } catch {
      setBookmarks(before)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, toggleBookmark, saveDiet }}>
      {children}
    </AuthContext.Provider>
  )
}