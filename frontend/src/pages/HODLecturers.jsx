import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { hodLinks } from '../links'
import { apiFetch } from '../api'

function HODLecturers() {
  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staff'))
    } catch {
      return null
    }
  })
  const [department, setDepartment] = useState('')
  const [lecturers, setLecturers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const loadLecturers = async (nextSearch = search) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (nextSearch.trim()) params.set('search', nextSearch.trim())
      const res = await apiFetch(`/api/hod/lecturers?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load lecturers')
      setDepartment(data.department || '')
      setLecturers(data.lecturers || [])
    } catch (err) {
      setError(err.message || 'Failed to load lecturers')
      setLecturers([])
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
        const res = await apiFetch('/api/hod/lecturers')
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load lecturers')
        setDepartment(data.department || staff.department)
        setLecturers(data.lecturers || [])
      } catch (err) {
        setError(err.message || 'Failed to load lecturers')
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
          <h1 className="text-2xl font-bold text-gray-800">Department Lecturers</h1>
          <p className="text-sm text-gray-500">
            {department || staff.department} — {lecturers.length} staff member{lecturers.length === 1 ? '' : 's'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <input
              type="text"
              placeholder="Search name, staff ID, or email..."
              value={search}
              onChange={(e) => {
                const val = e.target.value
                setSearch(val)
                loadLecturers(val)
              }}
              className="w-full sm:w-96 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">Staff ID</th>
                  <th className="text-left p-3">Rank & Qualification</th>
                  <th className="text-center p-3">Role</th>
                  <th className="text-center p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr><td colSpan="5" className="text-center py-8 text-gray-400">Loading lecturers...</td></tr>
                ) : lecturers.length === 0 ? (
                  <tr><td colSpan="5" className="text-center py-8 text-gray-500">No lecturers found.</td></tr>
                ) : (
                  lecturers.map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <p className="font-semibold text-gray-800">{l.full_name}</p>
                        <p className="text-xs text-gray-400">{l.email} {l.phone ? `• ${l.phone}` : ''}</p>
                      </td>
                      <td className="p-3 text-gray-700">{l.staff_id}</td>
                      <td className="p-3 text-xs text-gray-600">
                        {[l.rank, l.qualification].filter(Boolean).join(' • ') || '—'}
                      </td>
                      <td className="p-3 text-center">
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold uppercase bg-orange-100 text-orange-700">
                          {l.role}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          l.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                        }`}>
                          {l.is_active ? 'Active' : 'Inactive'}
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

export default HODLecturers
