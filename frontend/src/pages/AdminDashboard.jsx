import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { adminLinks } from '../links'
import { apiFetch } from '../api'
import * as Icons from 'react-icons/io5'

const DOT_COLORS = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500'
}

const formatRelativeTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSeconds < 60) return 'Just now'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes} min${diffMinutes === 1 ? '' : 's'} ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
  return date.toLocaleDateString()
}

function AdminDashboard() {
  const [admin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin'))
    } catch {
      return null
    }
  })
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!admin) {
      navigate('/admin/login')
      return
    }

    if (admin.first_login) {
      navigate('/change-password')
      return
    }

    const loadDashboard = async () => {
      try {
        const response = await apiFetch('/api/dashboard/admin')
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Failed to load dashboard')
        }
        setDashboard(data)
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data')
      }
      setLoading(false)
    }

    loadDashboard()
  }, [navigate, admin])

  if (!admin) return null

  const stats = dashboard?.stats || {
    total_students: 0,
    active_students: 0,
    total_staff: 0,
    total_departments: 0,
    total_courses: 0,
    pending_actions_count: 0
  }
  const activities = dashboard?.recent_activities || []
  const pendingActions = dashboard?.pending_actions || []

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="admin" user={admin.full_name} links={adminLinks} />

      <div className="p-6 max-w-6xl mx-auto">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Admin Info Card */}
        <div className="bg-white rounded-xl shadow p-6 mb-6 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="text-6xl">🛡️</div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{admin.full_name}</h2>
            <p className="text-gray-500 text-sm">Admin ID: {admin.admin_id}</p>
            <p className="text-gray-500 text-sm">Office: {admin.office}</p>
            <p className="text-gray-500 text-sm">Access Level: {admin.access_level}</p>
            {dashboard && (
              <p className="text-xs text-gray-700 font-semibold mt-1">
                Active: {dashboard.session} — Semester {dashboard.semester}
              </p>
            )}
          </div>
          <div className="sm:ml-auto text-center bg-red-50 rounded-xl p-4 min-w-[140px]">
            <p className="text-sm text-gray-500">Role</p>
            <p className="text-2xl font-bold text-red-700 capitalize">{admin.role}</p>
            <p className="text-xs text-gray-500">Authorized Personnel</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-4">
          <button
            onClick={() => navigate('/admin/students')}
            className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition"
          >
            <p className="text-2xl font-bold text-blue-700">
              {loading ? '...' : stats.total_students}
            </p>
            <p className="text-sm text-gray-500">Total Students</p>
          </button>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-green-600">
              {loading ? '...' : stats.total_staff}
            </p>
            <p className="text-sm text-gray-500">Total Staff</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-yellow-500">
              {loading ? '...' : stats.total_departments}
            </p>
            <p className="text-sm text-gray-500">Departments</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-red-500">
              {loading ? '...' : stats.pending_actions_count}
            </p>
            <p className="text-sm text-gray-500">Pending Actions</p>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Recent Activities */}
          <div className="bg-white rounded-xl shadow p-6">
            <h3 className="font-bold text-gray-800 mb-4">📋 Recent Activities</h3>
            {loading ? (
              <p className="text-sm text-gray-400 py-4">Loading recent activity...</p>
            ) : activities.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No recent portal activity yet.</p>
            ) : (
              activities.map((item, i) => (
                <div key={i} className="flex justify-between items-center gap-3 py-2.5 border-b last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLORS[item.type] || 'bg-gray-400'}`}></div>
                    <p className="text-sm text-gray-700 truncate">{item.action}</p>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Quick Links + Pending */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">⚡ Admin Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                {adminLinks.slice(1).map((link, i) => {
                  const Icon = Icons[link.icon]
                  if (!Icon) return null
                  return (
                    <button
                      key={i}
                      onClick={() => navigate(link.path)}
                      className="flex items-center gap-2 bg-gray-50 hover:bg-red-50 border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-700 transition"
                    >
                      <Icon className="text-lg" />
                      <span>{link.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Pending Actions */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">⚠️ Pending Actions</h3>
              {loading ? (
                <p className="text-sm text-gray-400">Checking pending actions...</p>
              ) : pendingActions.length === 0 ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-green-800">All Clear</p>
                  <p className="text-xs text-green-700 mt-1">
                    No pending approvals, payments, or SIWES reviews right now.
                  </p>
                </div>
              ) : (
                pendingActions.map((item, i) => (
                  <div
                    key={i}
                    className={`rounded-lg p-3 mb-2 last:mb-0 border ${
                      item.urgent
                        ? 'bg-red-50 border-red-200'
                        : 'bg-yellow-50 border-yellow-200'
                    }`}
                  >
                    <p className={`text-sm font-semibold ${
                      item.urgent ? 'text-red-700' : 'text-yellow-700'
                    }`}>
                      {item.action}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard