import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { hodLinks } from '../links'
import { apiFetch } from '../api'

function HODStudents() {
  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staff'))
    } catch {
      return null
    }
  })
  const [department, setDepartment] = useState('')
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const loadStudents = async (nextSearch = search, nextLevel = levelFilter) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (nextSearch.trim()) params.set('search', nextSearch.trim())
      if (nextLevel) params.set('level', nextLevel)
      const res = await apiFetch(`/api/hod/students?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load students')
      setDepartment(data.department || '')
      setStudents(data.students || [])
    } catch (err) {
      setError(err.message || 'Failed to load students')
      setStudents([])
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!staff) {
      navigate('/staff/login')
      return
    }
    const init = async () => {
      try {
        const res = await apiFetch('/api/hod/students')
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load students')
        setDepartment(data.department || staff.department)
        setStudents(data.students || [])
      } catch (err) {
        setError(err.message || 'Failed to load students')
      }
      setLoading(false)
    }
    init()
  }, [navigate, staff])

  if (!staff) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="hod" user={staff.full_name} links={hodLinks} />

      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Student Records</h1>
          <p className="text-sm text-gray-500">
            {department || staff.department} — {students.length} student{students.length === 1 ? '' : 's'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Search name or matric no..."
              value={search}
              onChange={(e) => {
                const val = e.target.value
                setSearch(val)
                loadStudents(val, levelFilter)
              }}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            />
            <select
              value={levelFilter}
              onChange={(e) => {
                const val = e.target.value
                setLevelFilter(val)
                loadStudents(search, val)
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">All Levels</option>
              {[100, 200, 300, 400, 500].map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}L</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                  <th className="text-left p-3">Student</th>
                  <th className="text-left p-3">Matric No</th>
                  <th className="text-left p-3">Program</th>
                  <th className="text-center p-3">Level</th>
                  <th className="text-center p-3">CGPA</th>
                  <th className="text-center p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-400">Loading students...</td></tr>
                ) : students.length === 0 ? (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-500">No students found.</td></tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <p className="font-semibold text-gray-800">{s.full_name}</p>
                        <p className="text-xs text-gray-400">{s.email}</p>
                      </td>
                      <td className="p-3 text-gray-700">{s.matric_no}</td>
                      <td className="p-3 text-xs text-gray-600">{s.program}</td>
                      <td className="p-3 text-center text-gray-700">{s.level}L</td>
                      <td className="p-3 text-center font-bold text-blue-700">{Number(s.cgpa || 0).toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          s.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                        }`}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HODStudents
