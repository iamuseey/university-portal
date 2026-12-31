import { Navigate } from 'react-router-dom'
import { getDashboardPath, getLoginPath, isTokenExpired, parseTokenPayload } from './api'

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('token')

  if (!token) {
    const fallbackLogin = allowedRoles ? getLoginPath(allowedRoles[0]) : '/login'
    return <Navigate to={fallbackLogin} replace />
  }

  const payload = parseTokenPayload(token)

  if (!payload || isTokenExpired(payload)) {
    const loginPath = getLoginPath(payload?.role)
    localStorage.clear()
    return <Navigate to={loginPath} replace />
  }

  if (allowedRoles && !allowedRoles.includes(payload.role)) {
    return <Navigate to={getDashboardPath(payload.role)} replace />
  }

  return children
}

export default ProtectedRoute