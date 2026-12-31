const API_URL = import.meta.env.VITE_API_URL

export const STAFF_ROLES = ['staff', 'lecturer', 'hod', 'dean', 'bursar']
export const HOD_ROLES = ['hod', 'dean']

export function getLoginPath(role) {
  if (role === 'admin') return '/admin/login'
  if (STAFF_ROLES.includes(role)) return '/staff/login'
  return '/login'
}

export function getDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard'
  if (HOD_ROLES.includes(role)) return '/hod/dashboard'
  if (STAFF_ROLES.includes(role)) return '/staff/dashboard'
  return '/student/dashboard'
}

export function parseTokenPayload(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export function isTokenExpired(payload) {
  return Boolean(payload?.exp && payload.exp * 1000 < Date.now())
}

export function getStoredRole() {
  const token = localStorage.getItem('token')
  const payload = token ? parseTokenPayload(token) : null
  if (payload?.role) return payload.role

  const admin = localStorage.getItem('admin')
  if (admin) return 'admin'

  const staff = localStorage.getItem('staff')
  if (staff) {
    try {
      return JSON.parse(staff)?.role || 'staff'
    } catch {
      return 'staff'
    }
  }

  if (localStorage.getItem('student')) return 'student'
  return null
}

/**
 * Shared fetch wrapper that attaches the JWT Bearer token and handles
 * expired/invalid sessions consistently.
 */
export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token')
  const headers = {
    ...(options.headers || {})
  }

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  })

  if (response.status === 401 && !path.includes('/login')) {
    const role = getStoredRole()
    const currentPath = window.location.pathname
    localStorage.clear()
    const loginPath = role
      ? getLoginPath(role)
      : currentPath.startsWith('/admin')
        ? '/admin/login'
        : currentPath.startsWith('/staff') || currentPath.startsWith('/hod')
          ? '/staff/login'
          : '/login'
    if (currentPath !== loginPath) {
      window.location.replace(loginPath)
    }
  }

  return response
}

export const DEFAULT_ACADEMIC_SETTINGS = {
  current_session: '2025/2026',
  current_semester: 1,
  admission_session: '2026/2027'
}

export async function fetchAcademicSettings() {
  try {
    const response = await apiFetch('/api/academic/current')
    if (!response.ok) return DEFAULT_ACADEMIC_SETTINGS
    const data = await response.json()
    return {
      current_session: data.current_session || DEFAULT_ACADEMIC_SETTINGS.current_session,
      current_semester: Number(data.current_semester) || DEFAULT_ACADEMIC_SETTINGS.current_semester,
      admission_session: data.admission_session || DEFAULT_ACADEMIC_SETTINGS.admission_session
    }
  } catch {
    return DEFAULT_ACADEMIC_SETTINGS
  }
}

export default API_URL