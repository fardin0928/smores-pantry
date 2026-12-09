import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/useAuth'

// After logging in they are returned to the page they wanted.
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="mt-20 text-center text-xl">Loading...</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  return children
}

export default ProtectedRoute
