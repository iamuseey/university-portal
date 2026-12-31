import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { staffLinks, hodLinks } from '../links'
import { apiFetch, fetchAcademicSettings, DEFAULT_ACADEMIC_SETTINGS, HOD_ROLES } from '../api'

function StaffResultsStatus() {
  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staff'))
    } catch {
      return null
    }
  })
  const [session, setSession] = useState(DEFAULT_ACADEMIC_SETTINGS.current_session)
  const [semester, setSemester] = useState(DEFAULT_ACADEMIC_SETTINGS.current_semester)
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [submittingKey, setSubmittingKey] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const loadMySubmissions = async (targetSession = session, targetSemester = semester) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        session: targetSession,
        semester: String(targetSemester)
      })
      const res = await apiFetch(`/api/scores/my-submissions?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load submissions')
      setSubmissions(data.submissions || [])
    } catch (err) {
      setError(err.message || 'Failed to load submissions')
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!staff) {
      navigate('/staff/login')
      return
    }
    const init = async () => {
      const settings = await fetchAcademicSettings()
      setSession(settings.current_session)
      setSemester(settings.current_semester)
      try {
        const params = new URLSearchParams({
          session: settings.current_session,
          semester: String(settings.current_semester)
        })
        const res = await apiFetch(`/api/scores/my-submissions?${params.toString()}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load submissions')
        setSubmissions(data.submissions || [])
      } catch (err) {
        setError(err.message || 'Failed to load submissions')
      }
      setLoading(false)
    }
    init()
  }, [navigate, staff])

  const handleSubmit = async (sub) => {
    const key = `${sub.course_id}-${sub.session}-${sub.semester}`
    setSubmittingKey(key)
    setMessage('')
    setError('')
    try {
      const res = await apiFetch('/api/scores/submit', {
        method: 'POST',
        body: JSON.stringify({
          course_id: sub.course_id,
          session: sub.session,
          semester: sub.semester
        })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to submit results')
      } else {
        setMessage(`${sub.code} submitted to HOD (${data.updated_count} students).`)
        await loadMySubmissions(session, semester)
      }
    } catch {
      setError('Failed to submit results')
    }
    setSubmittingKey('')
  }

  if (!staff) return null
  const isHod = HOD_ROLES.includes(staff.role)

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role={isHod ? 'hod' : 'staff'} user={staff.full_name} links={isHod ? hodLinks : staffLinks} />

      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Result Submissions</h1>
            <p className="text-sm text-gray-500">
              {session} Semester {semester} — track drafts, submissions, and HOD approvals.
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={semester}
              onChange={(e) => {
                const nextSem = Number(e.target.value)
                setSemester(nextSem)
                loadMySubmissions(session, nextSem)
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value={1}>Semester 1</option>
              <option value={2}>Semester 2</option>
            </select>
            <button
              onClick={() => navigate('/staff/scores')}
              className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Enter Scores
            </button>
          </div>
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

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                  <th className="text-left p-4">Course</th>
                  <th className="text-center p-4">Level</th>
                  <th className="text-center p-4">Students</th>
                  <th className="text-center p-4">Average</th>
                  <th className="text-center p-4">Status</th>
                  <th className="text-center p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-400">Loading submissions...</td></tr>
                ) : submissions.length === 0 ? (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-500">No scores entered for this semester yet.</td></tr>
                ) : (
                  submissions.map((sub, i) => {
                    const key = `${sub.course_id}-${sub.session}-${sub.semester}`
                    return (
                      <tr key={`${key}-${sub.status}-${i}`} className="hover:bg-gray-50">
                        <td className="p-4">
                          <p className="font-bold text-gray-800">{sub.code}</p>
                          <p className="text-xs text-gray-500">{sub.title}</p>
                        </td>
                        <td className="p-4 text-center text-gray-700">{sub.level}L</td>
                        <td className="p-4 text-center text-gray-700">{sub.student_count}</td>
                        <td className="p-4 text-center font-semibold text-gray-800">{sub.average_score}</td>
                        <td className="p-4 text-center">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                            sub.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : sub.status === 'submitted'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-blue-100 text-blue-700'
                          }`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          {sub.status === 'pending' ? (
                            <button
                              onClick={() => handleSubmit(sub)}
                              disabled={submittingKey === key}
                              className="bg-green-700 hover:bg-green-800 text-white px-3 py-1 rounded-lg text-xs font-semibold disabled:opacity-50"
                            >
                              {submittingKey === key ? 'Submitting...' : 'Submit to HOD'}
                            </button>
                          ) : (
                            <button
                              onClick={() => navigate('/staff/scores')}
                              className="text-xs font-semibold text-gray-600 hover:underline"
                            >
                              View
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StaffResultsStatus
