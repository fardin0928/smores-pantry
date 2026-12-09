import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from './useAuth'
import { KitchenContext } from './kitchenContext'

// Holds the logged-in user's pantry and shopping list so every page sees the same data.
// Each action calls the server and then stores what it sends back.
export function KitchenProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const [kitchen, setKitchen] = useState({ owner: null, pantry: null, shopping: null, error: '' })

  useEffect(() => {
    if (!userId) return
    let ignore = false
    Promise.all([api('/pantry'), api('/shopping')])
      .then(([pantry, shopping]) => {
        if (!ignore) setKitchen({ owner: userId, pantry, shopping, error: '' })
      })
      .catch((err) => {
        if (!ignore) setKitchen({ owner: userId, pantry: [], shopping: [], error: err.message })
      })
    return () => {
      ignore = true
    }
  }, [userId])

  // Only show data that belongs to whoever is logged in right now
  const mine = userId && kitchen.owner === userId
  const pantry = mine ? kitchen.pantry : null
  const shopping = mine ? kitchen.shopping : null

  const setPantry = useCallback((next) => setKitchen((k) => ({ ...k, pantry: next })), [])
  const setShopping = useCallback((next) => setKitchen((k) => ({ ...k, shopping: next })), [])

  const addPantryItems = async (items) => {
    setPantry(await api('/pantry', { method: 'POST', body: { items } }))
  }
  const updateExpiry = async (id, expiresOn) => {
    setPantry(await api(`/pantry/${id}`, { method: 'PATCH', body: { expiresOn } }))
  }
  const removePantryItem = async (id) => {
    setPantry(await api(`/pantry/${id}`, { method: 'DELETE' }))
  }

  const addToShopping = async (items, recipeId) => {
    const data = await api('/shopping', { method: 'POST', body: { items, recipeId } })
    setShopping(data.shoppingList)
    return data.added
  }
  const toggleShopping = async (id, checked) => {
    setShopping(await api(`/shopping/${id}`, { method: 'PATCH', body: { checked } }))
  }
  const removeShopping = async (id) => {
    setShopping(await api(`/shopping/${id}`, { method: 'DELETE' }))
  }
  const checkout = async () => {
    const data = await api('/shopping/checkout', { method: 'POST' })
    setKitchen((k) => ({ ...k, pantry: data.pantry, shopping: data.shoppingList }))
    return data.moved
  }

  const cook = async (recipeId, used) => {
    const data = await api(`/recipes/${recipeId}/cook`, { method: 'POST', body: { used } })
    setPantry(data.pantry)
    return data
  }

  const value = {
    pantry,
    shopping,
    error: mine ? kitchen.error : '',
    addPantryItems,
    updateExpiry,
    removePantryItem,
    addToShopping,
    toggleShopping,
    removeShopping,
    checkout,
    cook,
  }

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>
}
