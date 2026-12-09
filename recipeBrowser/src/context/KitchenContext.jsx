import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from './useAuth'
import { KitchenContext } from './kitchenContext'

const empty = { owner: null, pantry: null, shopping: null, household: null, error: '' }

// Holds the shared fridge (pantry), shopping list and household for whoever is logged in,
// so every page sees the same data. Each action calls the server and stores what it sends back.
export function KitchenProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const [kitchen, setKitchen] = useState(empty)

  const load = useCallback(async () => {
    const [pantry, shopping, household] = await Promise.all([
      api('/pantry'),
      api('/shopping'),
      api('/household'),
    ])
    return { pantry, shopping: shopping.shoppingList, household }
  }, [])

  useEffect(() => {
    if (!userId) return
    let ignore = false
    const refresh = () =>
      load()
        .then((data) => {
          if (!ignore) setKitchen({ owner: userId, ...data, error: '' })
        })
        .catch((err) => {
          if (!ignore) setKitchen((k) => ({ ...empty, ...k, owner: userId, error: err.message }))
        })

    refresh()
    // Roommates change things too: catch up when the user comes back to the tab,
    // and every 20 seconds while it's open, so food someone took disappears on its own
    const visible = () => document.visibilityState === 'visible'
    const onFocus = () => visible() && refresh()
    const timer = setInterval(onFocus, 20_000)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      ignore = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [userId, load])

  // Only show data that belongs to whoever is logged in right now
  const mine = Boolean(userId) && kitchen.owner === userId

  const patch = useCallback((next) => setKitchen((k) => ({ ...k, ...next })), [])
  const reloadHousehold = async () => patch({ household: await api('/household') })

  // ---- Fridge ----
  const addPantryItems = async (items) => {
    patch({ pantry: await api('/pantry', { method: 'POST', body: { items } }) })
    reloadHousehold()
  }
  const updatePantryItem = async (id, changes) => {
    patch({ pantry: await api(`/pantry/${id}`, { method: 'PATCH', body: changes }) })
  }
  const claimPantryItem = async (id) => {
    try {
      patch({ pantry: await api(`/pantry/${id}/claim`, { method: 'POST' }) })
      reloadHousehold()
    } catch (err) {
      // Someone got there first: reload so the item disappears, then show the message
      api('/pantry').then((pantry) => patch({ pantry })).catch(() => {})
      throw err
    }
  }
  // reason: 'used' (finished it), 'wasted' (threw it out) or nothing (added by mistake)
  const removePantryItem = async (id, reason) => {
    patch({ pantry: await api(`/pantry/${id}`, { method: 'DELETE', params: { reason } }) })
    if (reason) reloadHousehold()
  }

  // ---- Shopping ----
  const addToShopping = async (items, recipeId) => {
    const data = await api('/shopping', { method: 'POST', body: { items, recipeId } })
    patch({ shopping: data.shoppingList })
    return data.added
  }
  const claimShopping = async (id) => {
    try {
      patch({ shopping: (await api(`/shopping/${id}/claim`, { method: 'POST' })).shoppingList })
    } catch (err) {
      // A roommate claimed it first: show who's getting it now
      api('/shopping').then((data) => patch({ shopping: data.shoppingList })).catch(() => {})
      throw err
    }
  }
  const toggleShopping = async (id, checked) => {
    patch({ shopping: (await api(`/shopping/${id}`, { method: 'PATCH', body: { checked } })).shoppingList })
  }
  const removeShopping = async (id) => {
    patch({ shopping: (await api(`/shopping/${id}`, { method: 'DELETE' })).shoppingList })
  }
  // payment: { paid: '12.50', split: true } to split the cost with the house
  const checkout = async (payment = {}) => {
    const data = await api('/shopping/checkout', { method: 'POST', body: payment })
    patch({ pantry: data.pantry, shopping: data.shoppingList })
    reloadHousehold()
    return data.moved
  }

  // ---- Cooking ----
  // leftovers: { add: true, shared: true } puts the rest of the meal back in the fridge
  const cook = async (recipeId, used, leftovers) => {
    const data = await api(`/recipes/${recipeId}/cook`, { method: 'POST', body: { used, leftovers } })
    patch({ pantry: data.pantry })
    reloadHousehold()
    return data
  }

  // ---- Household ----
  // Joining or leaving changes whose food you can see, so reload everything
  const switchHousehold = async (path, body) => {
    await api(path, { method: 'POST', body })
    const data = await load()
    setKitchen({ owner: userId, ...data, error: '' })
    return data.household
  }
  const joinHousehold = (code) => switchHousehold('/household/join', { code })
  const leaveHousehold = () => switchHousehold('/household/leave')
  const renameHousehold = async (name) => {
    patch({ household: await api('/household', { method: 'PATCH', body: { name } }) })
  }

  // ---- Money ----
  const addExpense = async (amount, note) => {
    patch({ household: await api('/household/expenses', { method: 'POST', body: { amount, note } }) })
  }
  const settleUp = async (to, amount) => {
    patch({ household: await api('/household/settle', { method: 'POST', body: { to, amount } }) })
  }

  const value = {
    pantry: mine ? kitchen.pantry : null,
    shopping: mine ? kitchen.shopping : null,
    household: mine ? kitchen.household : null,
    error: mine ? kitchen.error : '',
    addPantryItems,
    updatePantryItem,
    claimPantryItem,
    removePantryItem,
    addToShopping,
    claimShopping,
    toggleShopping,
    removeShopping,
    checkout,
    cook,
    joinHousehold,
    leaveHousehold,
    renameHousehold,
    addExpense,
    settleUp,
  }

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>
}
