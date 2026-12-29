import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { staffLinks } from '../links'
import { apiFetch } from '../api'
import * as Icons from 'react-icons/io5'

function StaffDashboard() {
  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staff'))
    } catch {
      return null
    }
  })
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!staff) {
      navigate('/staff/login')
      return
    }

    if (staff.first_login) {
      navigate('/change-password')
      return
    }

    const loadDashboard = async () => {
      try {
        const response = await apiFetch('/api/dashboard/staff')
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
  }, [navigate, staff])

  if (!staff) return null

  const stats = dashboard?.stats || {
    courses_count: 0,
    total_students: 0,
    pending_results_count: 0,
    submitted_results_count: 0
  }
  const courses = dashboard?.courses || []

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="staff" user={staff.full_name} links={staffLinks} />

      <div className="p-6 max-w-6xl mx-auto">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Staff Info Card */}
        <div className="bg-white rounded-xl shadow p-6 mb-6 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="text-6xl">👨‍🏫</div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{staff.full_name}</h2>
            <p className="text-gray-500 text-sm">Staff ID: {staff.staff_id}</p>
            <p className="text-gray-500 text-sm">Department: {staff.department}</p>
            <p className="text-gray-500 text-sm">Rank: {staff.rank} | {staff.qualification}</p>
            {dashboard && (
              <p className="text-xs text-green-700 font-semibold mt-1">
                {dashboard.session} — Semester {dashboard.semester}
              </p>
            )}
          </div>
          <div className="sm:ml-auto text-center bg-green-50 rounded-xl p-4 min-w-[140px]">
            <p className="text-sm text-gray-500">Role</p>
            <p className="text-2xl font-bold text-green-700 capitalize">{staff.role}</p>
            <p className="text-xs text-gray-500">{staff.faculty}</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-4">
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-green-700">
              {loading ? '...' : stats.courses_count}
            </p>
            <p className="text-sm text-gray-500">Dept Courses</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">
              {loading ? '...' : stats.total_students}
            </p>
            <p className="text-sm text-gray-500">Registered Students</p>
          </div>
          <button
            onClick={() => navigate('/staff/scores')}
            className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition"
          >
            <p className="text-2xl font-bold text-yellow-500">
              {loading ? '...' : stats.pending_results_count}
            </p>
            <p className="text-sm text-gray-500">Draft Scores</p>
          </button>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-green-600">
              {loading ? '...' : stats.submitted_results_count}
            </p>
            <p className="text-sm text-gray-500">Submitted to HOD</p>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Department Courses */}
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800">📚 Department Courses</h3>
              <button
                onClick={() => navigate('/staff/scores')}
                className="text-xs font-semibold text-green-700 hover:underline"
              >
                Enter Scores →
              </button>
            </div>
            {loading ? (
              <p className="text-sm text-gray-400 py-4">Loading courses...</p>
            ) : courses.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No courses found for {staff.department}.</p>
            ) : (
              courses.slice(0, 8).map((course) => (
                <button
                  key={course.id}
                  onClick={() => navigate('/staff/scores')}
                  className="w-full text-left flex justify-between items-center py-2.5 border-b last:border-0 hover:bg-gray-50 transition"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{course.code}</p>
                    <p className="text-xs text-gray-500">{course.title} • {course.level}L</p>
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                    {course.student_count} students
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Quick Links + Status */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">⚡ Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                {staffLinks.map((link, i) => {
                  const Icon = Icons[link.icon]
                  if (!Icon) return null
                  return (
                    <button
                      key={i}
                      onClick={() => navigate(link.path)}
                      className="flex items-center gap-2 bg-gray-50 hover:bg-green-50 border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-700 transition"
                    >
                      <Icon className="text-lg" />
                      <span>{link.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">🔔 Score Submission Status</h3>
              {loading ? (
                <p className="text-sm text-gray-400">Checking status...</p>
              ) : stats.pending_results_count > 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-yellow-800">Unsubmitted Drafts</p>
                  <p className="text-xs text-yellow-700 mt-1">
                    You have {stats.pending_results_count} course {stats.pending_results_count === 1 ? 'draft' : 'drafts'} waiting to be submitted to the HOD.
                  </p>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-green-800">Up to Date</p>
                  <p className="text-xs text-green-700 mt-1">
                    No unsubmitted draft scores for {dashboard?.session} Semester {dashboard?.semester}.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StaffDashboard