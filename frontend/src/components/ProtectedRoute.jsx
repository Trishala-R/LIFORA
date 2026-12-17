
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth()

  // Check whether the user is logged in
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  // Check whether the user's role is allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
