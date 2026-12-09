import { useContext } from 'react'
import { KitchenContext } from './kitchenContext'

export const useKitchen = () => useContext(KitchenContext)
