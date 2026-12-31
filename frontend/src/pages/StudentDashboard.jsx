import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { studentLinks } from '../links'
import { apiFetch } from '../api'
import * as Icons from 'react-icons/io5'

function StudentDashboard() {
  const [student] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('student'))
    } catch {
      return null
    }
  })
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!student) {
      navigate('/login')
      return
    }

    const loadDashboard = async () => {
      try {
        const response = await apiFetch('/api/dashboard/student')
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
  }, [navigate, student])

  if (!student) return null

  const stats = dashboard?.stats || {
    registered_courses_count: 0,
    total_units: 0,
    fees_paid: false,
    pending_results_count: 0,
    approved_results_count: 0
  }
  const courses = dashboard?.registered_courses || []
  const cgpa = dashboard ? dashboard.cgpa : Number(student.cgpa || 0)
  const classification = dashboard?.classification || (
    cgpa >= 4.5 ? 'First Class Honours' :
    cgpa >= 3.5 ? 'Second Class Upper' :
    cgpa >= 2.4 ? 'Second Class Lower' :
    cgpa >= 1.5 ? 'Third Class' : 'Pass'
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="student" user={student.full_name} links={studentLinks} />

      <div className="p-6 max-w-6xl mx-auto">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Student Info Card */}
        <div className="bg-white rounded-xl shadow p-6 mb-6 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="text-6xl">👤</div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{student.full_name}</h2>
            <p className="text-gray-500 text-sm">Matric No: {student.matric_no}</p>
            <p className="text-gray-500 text-sm">Department: {student.department}</p>
            <p className="text-gray-500 text-sm">
              Level: {student.level}L | Faculty: {student.faculty}
            </p>
            {dashboard && (
              <p className="text-xs text-blue-700 font-semibold mt-1">
                {dashboard.session} — Semester {dashboard.semester}
              </p>
            )}
          </div>
          <div className="sm:ml-auto text-center bg-blue-50 rounded-xl p-4 min-w-[140px]">
            <p className="text-sm text-gray-500">Current CGPA</p>
            <p className="text-4xl font-bold text-blue-700">
              {loading ? '...' : Number(cgpa).toFixed(2)}
            </p>
            <p className="text-xs text-green-600 font-semibold">{classification}</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-4">
          <button
            onClick={() => navigate('/student/courses')}
            className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition"
          >
            <p className="text-2xl font-bold text-blue-700">
              {loading ? '...' : stats.registered_courses_count}
            </p>
            <p className="text-sm text-gray-500">Registered Courses</p>
          </button>
          <button
            onClick={() => navigate('/student/fees')}
            className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition"
          >
            <p className={`text-2xl font-bold ${stats.fees_paid ? 'text-green-600' : 'text-red-500'}`}>
              {loading ? '...' : stats.fees_paid ? 'Paid' : 'Unpaid'}
            </p>
            <p className="text-sm text-gray-500">School Fees</p>
          </button>
          <button
            onClick={() => navigate('/student/results')}
            className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition"
          >
            <p className="text-2xl font-bold text-green-600">
              {loading ? '...' : stats.approved_results_count}
            </p>
            <p className="text-sm text-gray-500">Published Results</p>
          </button>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-2xl font-bold text-yellow-500">
              {loading ? '...' : stats.pending_results_count}
            </p>
            <p className="text-sm text-gray-500">Pending Results</p>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Registered Courses */}
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800">📚 Registered Courses</h3>
              <button
                onClick={() => navigate('/student/courses')}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Manage →
              </button>
            </div>
            {loading ? (
              <p className="text-sm text-gray-400 py-4">Loading courses...</p>
            ) : courses.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">
                No courses registered for this semester yet.
              </p>
            ) : (
              <>
                {courses.map((course) => (
                  <div key={course.id} className="flex justify-between items-center py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{course.code}</p>
                      <p className="text-xs text-gray-500">{course.title}</p>
                    </div>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                      {course.credit_units} units
                    </span>
                  </div>
                ))}
                <p className="text-xs text-gray-500 mt-3 text-right font-semibold">
                  Total: {stats.total_units} credit units
                </p>
              </>
            )}
          </div>

          {/* Quick Links + Status */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">⚡ Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                {studentLinks.map((link, i) => {
                  const Icon = Icons[link.icon]
                  if (!Icon) return null
                  return (
                    <button
                      key={i}
                      onClick={() => navigate(link.path)}
                      className="flex items-center gap-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-700 transition"
                    >
                      <Icon className="text-lg" />
                      <span>{link.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-bold text-gray-800 mb-4">🔔 Status Alerts</h3>
              {loading ? (
                <p className="text-sm text-gray-400">Checking status...</p>
              ) : !stats.fees_paid ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-2">
                  <p className="text-sm font-semibold text-red-800">School Fees Unpaid</p>
                  <p className="text-xs text-red-600 mt-1">
                    Complete your fee payment for {dashboard?.session} to unlock your exam card.
                  </p>
                </div>
              ) : stats.registered_courses_count === 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-yellow-800">Course Registration Pending</p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Register your courses for {dashboard?.session} Semester {dashboard?.semester}.
                  </p>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-green-800">All Set</p>
                  <p className="text-xs text-green-700 mt-1">
                    Fees paid and {stats.registered_courses_count} courses registered for {dashboard?.session}.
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

export default StudentDashboard