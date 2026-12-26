import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { hodLinks } from '../links'
import { apiFetch, fetchAcademicSettings } from '../api'
import * as Icons from 'react-icons/io5'

function HODDashboard() {
  const [staff, setStaff] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [counts, setCounts] = useState({ pending: 0, submitted: 0, approved: 0 })
  const [loadingResults, setLoadingResults] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const savedStaff = localStorage.getItem('staff')
    if (!savedStaff) {
      navigate('/staff/login')
      return
    }

    const staffData = JSON.parse(savedStaff)

    // FORCE PASSWORD CHANGE ON FIRST LOGIN
    if (staffData.first_login) {
      navigate('/change-password')
      return
    }

    setStaff(staffData)

    const loadSubmissions = async () => {
      try {
        const settings = await fetchAcademicSettings()
        const params = new URLSearchParams({
          session: settings.current_session,
          semester: String(settings.current_semester),
          status: 'all'
        })
        const response = await apiFetch(`/api/scores/submissions?${params.toString()}`)
        if (response.ok) {
          const data = await response.json()
          setSubmissions(data.submissions || [])
          setCounts(data.counts || { pending: 0, submitted: 0, approved: 0 })
        }
      } catch {
        // Leave empty state gracefully on dashboard load failure
      }
      setLoadingResults(false)
    }

    loadSubmissions()
  }, [navigate])

  if (!staff) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">

      <Navbar role="hod" user={staff.full_name} links={hodLinks} />

      <div className="p-6 max-w-6xl mx-auto">

        {/* HOD Info Card */}
        <div className="bg-white rounded-xl shadow p-6 mb-6 flex items-center gap-6">
          <div className="text-6xl">👨‍💼</div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{staff.full_name}</h2>
            <p className="text-gray-500 text-sm">Staff ID: {staff.staff_id}</p>
            <p className="text-gray-500 text-sm">Department: {staff.department}</p>
            <p className="text-gray-500 text-sm">Rank: {staff.rank} | {staff.qualification}</p>
          </div>
          <div className="ml-auto text-center bg-orange-50 rounded-xl p-4">
            <p className="text-sm text-gray-500">Role</p>
            <p className="text-2xl font-bold text-orange-700">HOD</p>
            <p className="text-xs text-gray-500">{staff.faculty} Faculty</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-4">
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-yellow-500">{counts.submitted}</p>
            <p className="text-sm text-gray-500">Awaiting Approval</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-gray-600">{counts.pending}</p>
            <p className="text-sm text-gray-500">Draft Results</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{counts.approved}</p>
            <p className="text-sm text-gray-500">Approved Results</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-blue-700">{submissions.length}</p>
            <p className="text-sm text-gray-500">Total Courses</p>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          {/* Pending Results */}
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800">📊 Results Awaiting Approval</h3>
              <button
                onClick={() => navigate('/hod/results')}
                className="text-xs font-semibold text-orange-700 hover:underline"
              >
                Review All →
              </button>
            </div>
            {loadingResults ? (
              <p className="text-sm text-gray-400 py-4">Loading results...</p>
            ) : submissions.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No submitted course results for this semester yet.</p>
            ) : (
              submissions.slice(0, 6).map((course, i) => (
                <button
                  key={`${course.course_id}-${course.status}-${i}`}
                  onClick={() => navigate('/hod/results')}
                  className="w-full text-left flex justify-between items-center py-2.5 border-b last:border-0 hover:bg-gray-50 transition"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{course.code} — {course.title}</p>
                    <p className="text-xs text-gray-500">{course.lecturer_name} • {course.student_count} students</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold capitalize ${
                    course.status === 'submitted'
                      ? 'bg-yellow-100 text-yellow-700'
                      : course.status === 'approved'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                  }`}>
                    {course.status}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Quick Links + Notifications */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">⚡ HOD Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                {hodLinks.slice(1).map((link, i) => {
                  const Icon = Icons[link.icon]
                  if (!Icon) return null
                  return (
                    <button
                      key={i}
                      onClick={() => navigate(link.path)}
                      className="flex items-center gap-2 bg-gray-50 hover:bg-orange-50 border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-700 transition"
                    >
                      <Icon className="text-lg" />
                      <span>{link.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">🔔 Notifications</h3>
              {counts.submitted > 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-yellow-800">Results Awaiting Approval</p>
                  <p className="text-xs text-yellow-700 mt-1">
                    {counts.submitted} course {counts.submitted === 1 ? 'submission is' : 'submissions are'} ready for your review.
                  </p>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-green-800">All Caught Up</p>
                  <p className="text-xs text-green-700 mt-1">
                    No course submissions are waiting for approval right now.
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

export default HODDashboard