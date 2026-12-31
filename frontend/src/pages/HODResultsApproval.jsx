import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { hodLinks, adminLinks } from '../links'
import { apiFetch, fetchAcademicSettings, DEFAULT_ACADEMIC_SETTINGS } from '../api'

function HODResultsApproval({ isAdminPortal = false }) {
  const storageKey = isAdminPortal ? 'admin' : 'staff'
  const loginPath = isAdminPortal ? '/admin/login' : '/staff/login'

  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey))
    } catch {
      return null
    }
  })
  const [session, setSession] = useState(DEFAULT_ACADEMIC_SETTINGS.current_session)
  const [semester, setSemester] = useState(DEFAULT_ACADEMIC_SETTINGS.current_semester)
  const [statusFilter, setStatusFilter] = useState('submitted')
  const [submissions, setSubmissions] = useState([])
  const [counts, setCounts] = useState({ pending: 0, submitted: 0, approved: 0 })
  const [selected, setSelected] = useState(null)
  const [details, setDetails] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const navigate = useNavigate()

  const loadSubmissions = async (targetSession, targetSemester, targetStatus) => {
    setLoadingList(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (targetSession) params.set('session', targetSession)
      if (targetSemester) params.set('semester', String(targetSemester))
      if (targetStatus) params.set('status', targetStatus)

      const response = await apiFetch(`/api/scores/submissions?${params.toString()}`)
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load submissions')
      }
      setSubmissions(data.submissions || [])
      setCounts(data.counts || { pending: 0, submitted: 0, approved: 0 })
    } catch (err) {
      setError(err.message || 'Failed to load submissions')
      setSubmissions([])
    }
    setLoadingList(false)
  }

  useEffect(() => {
    if (!staff) {
      navigate(loginPath)
      return
    }
    if (staff.first_login) {
      navigate('/change-password')
      return
    }

    const init = async () => {
      const settings = await fetchAcademicSettings()
      setSession(settings.current_session)
      setSemester(settings.current_semester)
      await loadSubmissions(settings.current_session, settings.current_semester, 'submitted')
    }
    init()
  }, [navigate, staff, loginPath])

  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus)
    setSelected(null)
    setDetails([])
    setMessage('')
    loadSubmissions(session, semester, nextStatus)
  }

  const handleSelectSubmission = async (sub) => {
    setSelected(sub)
    setDetails([])
    setMessage('')
    setError('')
    setLoadingDetails(true)

    try {
      const params = new URLSearchParams({
        course_id: String(sub.course_id),
        session: sub.session,
        semester: String(sub.semester)
      })
      const response = await apiFetch(`/api/scores/submission-details?${params.toString()}`)
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load course scores')
      }
      setDetails(data.results || [])
    } catch (err) {
      setError(err.message || 'Failed to load course scores')
    }
    setLoadingDetails(false)
  }

  const handleApprove = async () => {
    if (!selected) return
    setActionLoading(true)
    setMessage('')
    setError('')

    try {
      const response = await apiFetch('/api/scores/approve', {
        method: 'POST',
        body: JSON.stringify({
          course_id: selected.course_id,
          session: selected.session,
          semester: selected.semester
        })
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.message || 'Failed to approve results')
      } else {
        setMessage(`${selected.code} approved and published (${data.updated_count} students).`)
        setSelected(null)
        setDetails([])
        await loadSubmissions(session, semester, statusFilter)
      }
    } catch {
      setError('Failed to approve results')
    }
    setActionLoading(false)
  }

  const handleReject = async () => {
    if (!selected) return
    setActionLoading(true)
    setMessage('')
    setError('')

    try {
      const response = await apiFetch('/api/scores/reject', {
        method: 'POST',
        body: JSON.stringify({
          course_id: selected.course_id,
          session: selected.session,
          semester: selected.semester
        })
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.message || 'Failed to return results')
      } else {
        setMessage(`${selected.code} returned to lecturer for revision (${data.updated_count} students).`)
        setSelected(null)
        setDetails([])
        await loadSubmissions(session, semester, statusFilter)
      }
    } catch {
      setError('Failed to return results')
    }
    setActionLoading(false)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-700'
      case 'submitted':
        return 'bg-yellow-100 text-yellow-700'
      default:
        return 'bg-gray-100 text-gray-600'
    }
  }

  const getGradeBadge = (grade) => {
    switch (grade) {
      case 'A': return 'bg-green-100 text-green-700'
      case 'B': return 'bg-blue-100 text-blue-700'
      case 'C': return 'bg-yellow-100 text-yellow-700'
      case 'D': return 'bg-orange-100 text-orange-700'
      default: return 'bg-red-100 text-red-700'
    }
  }

  if (!staff) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar
        role={isAdminPortal ? 'admin' : 'hod'}
        user={staff.full_name}
        links={isAdminPortal ? adminLinks : hodLinks}
      />

      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              {isAdminPortal ? 'Results Control' : 'Approve Results'}
            </h2>
            <p className="text-sm text-gray-500">
              {isAdminPortal ? 'All Departments' : staff.department} • {session} Semester {semester}
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={semester}
              onChange={(e) => {
                const nextSem = Number(e.target.value)
                setSemester(nextSem)
                setSelected(null)
                setDetails([])
                loadSubmissions(session, nextSem, statusFilter)
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value={1}>Semester 1</option>
              <option value={2}>Semester 2</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-yellow-600">{counts.submitted}</p>
            <p className="text-xs text-gray-500 mt-1">Awaiting Approval</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-gray-600">{counts.pending}</p>
            <p className="text-xs text-gray-500 mt-1">Lecturer Drafts</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-green-600">{counts.approved}</p>
            <p className="text-xs text-gray-500 mt-1">Approved</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          {[
            { key: 'submitted', label: 'Awaiting Approval' },
            { key: 'pending', label: 'Drafts' },
            { key: 'approved', label: 'Approved' },
            { key: 'all', label: 'All' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => handleStatusChange(tab.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                statusFilter === tab.key
                  ? 'bg-orange-700 text-white'
                  : 'bg-white text-gray-600 hover:bg-orange-50 shadow-sm'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {message && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 mb-4 text-sm font-medium">
            {message}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Course Submissions List */}
          <div className="lg:col-span-1 bg-white rounded-xl shadow overflow-hidden">
            <div className="p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800 text-sm">Course Submissions</h3>
            </div>
            {loadingList ? (
              <div className="p-8 text-center text-gray-400 text-sm">Loading submissions...</div>
            ) : submissions.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                No courses found for this filter.
              </div>
            ) : (
              <div className="divide-y">
                {submissions.map((sub, i) => {
                  const isSelected =
                    selected &&
                    selected.course_id === sub.course_id &&
                    selected.session === sub.session &&
                    selected.semester === sub.semester &&
                    selected.status === sub.status
                  return (
                    <button
                      key={`${sub.course_id}-${sub.session}-${sub.semester}-${sub.status}-${i}`}
                      onClick={() => handleSelectSubmission(sub)}
                      className={`w-full text-left p-4 transition ${
                        isSelected ? 'bg-orange-50 border-l-4 border-orange-600' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-gray-800 text-sm">{sub.code}</p>
                          <p className="text-xs text-gray-600">{sub.title}</p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${getStatusBadge(sub.status)}`}>
                          {sub.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500 mt-2">
                        <span>{sub.lecturer_name}</span>
                        <span>{sub.student_count} students • Avg {sub.average_score}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Score Inspection & Approval Panel */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
            {!selected ? (
              <div className="p-12 text-center text-gray-400">
                <p className="text-4xl mb-3">📋</p>
                <p className="text-sm">Select a course submission on the left to review scores.</p>
              </div>
            ) : (
              <div>
                <div className="p-5 border-b bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">
                      {selected.code} — {selected.title}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {selected.level}L • {selected.credit_units} units • Lecturer: {selected.lecturer_name}
                    </p>
                  </div>
                  <span className={`self-start text-xs px-3 py-1 rounded-full font-semibold capitalize ${getStatusBadge(selected.status)}`}>
                    {selected.status}
                  </span>
                </div>

                {loadingDetails ? (
                  <div className="p-10 text-center text-gray-400 text-sm">Loading student scores...</div>
                ) : details.length === 0 ? (
                  <div className="p-10 text-center text-gray-400 text-sm">No score records found.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                          <th className="text-left p-3">Student</th>
                          <th className="text-left p-3">Matric No</th>
                          <th className="text-center p-3">CA (30)</th>
                          <th className="text-center p-3">Exam (70)</th>
                          <th className="text-center p-3">Total</th>
                          <th className="text-center p-3">Grade</th>
                          <th className="text-center p-3">GP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {details.map((row) => (
                          <tr key={row.id} className="hover:bg-gray-50 text-sm">
                            <td className="p-3 font-medium text-gray-800">{row.full_name}</td>
                            <td className="p-3 text-gray-600">{row.matric_no}</td>
                            <td className="p-3 text-center text-gray-700">{row.ca_score}</td>
                            <td className="p-3 text-center text-gray-700">{row.exam_score}</td>
                            <td className="p-3 text-center font-bold text-gray-800">{row.total_score}</td>
                            <td className="p-3 text-center">
                              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${getGradeBadge(row.grade)}`}>
                                {row.grade}
                              </span>
                            </td>
                            <td className="p-3 text-center text-gray-700">{row.grade_point}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {selected.status === 'submitted' && (
                  <div className="p-4 border-t bg-gray-50 flex flex-col sm:flex-row justify-end gap-3">
                    <button
                      onClick={handleReject}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-100 text-red-700 hover:bg-red-200 transition disabled:opacity-50"
                    >
                      Return to Lecturer
                    </button>
                    <button
                      onClick={handleApprove}
                      disabled={actionLoading}
                      className="px-5 py-2 rounded-lg text-sm font-semibold bg-green-700 text-white hover:bg-green-800 transition disabled:opacity-50"
                    >
                      {actionLoading ? 'Processing...' : 'Approve & Publish Results'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HODResultsApproval
