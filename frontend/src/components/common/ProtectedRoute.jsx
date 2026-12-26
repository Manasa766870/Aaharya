import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { DASHBOARD_HOME } from '../../utils/format'

export default function ProtectedRoute({ roles, children }) {
  const { auth } = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  if (roles && !roles.includes(auth.role)) {
    return <Navigate to={DASHBOARD_HOME[auth.role] || '/'} replace />
  }
  return children
}
