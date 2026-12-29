import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { adminLinks } from '../links'
import { apiFetch } from '../api'

function AdminSettings() {
  const [admin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin'))
    } catch {
      return null
    }
  })
  const [form, setForm] = useState({
    current_session: '',
    current_semester: 1,
    admission_session: ''
  })
  const [updatedAt, setUpdatedAt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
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

    const loadSettings = async () => {
      try {
        const res = await apiFetch('/api/academic/current')
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load settings')
        setForm({
          current_session: data.current_session || '',
          current_semester: Number(data.current_semester) || 1,
          admission_session: data.admission_session || ''
        })
        setUpdatedAt(data.updated_at || null)
      } catch (err) {
        setError(err.message || 'Failed to load academic settings')
      }
      setLoading(false)
    }

    loadSettings()
  }, [navigate, admin])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const res = await apiFetch('/api/academic/current', {
        method: 'PUT',
        body: JSON.stringify({
          current_session: form.current_session.trim(),
          current_semester: Number(form.current_semester),
          admission_session: form.admission_session.trim()
        })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to update settings')
      } else {
        setMessage('Academic settings updated. All portals now use the new session and semester.')
        setUpdatedAt(data.settings?.updated_at || new Date().toISOString())
      }
    } catch {
      setError('Failed to connect to server')
    }
    setSaving(false)
  }

  if (!admin) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="admin" user={admin.full_name} links={adminLinks} />

      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-6 border-b bg-gray-50">
            <h1 className="text-2xl font-bold text-gray-800">System Settings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Control the active academic session, semester, and admission session across the portal.
            </p>
          </div>

          <div className="p-6">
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

            {loading ? (
              <p className="text-sm text-gray-400 py-8 text-center">Loading current settings...</p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Active Academic Session
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2025/2026"
                    value={form.current_session}
                    onChange={(e) => setForm({ ...form, current_session: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-700"
                  />
                  <p className="text-xs text-gray-400 mt-1">Format: YYYY/YYYY</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Active Semester
                  </label>
                  <select
                    value={form.current_semester}
                    onChange={(e) => setForm({ ...form, current_semester: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-700"
                  >
                    <option value={1}>First Semester (1)</option>
                    <option value={2}>Second Semester (2)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Default Admission Session
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026/2027"
                    value={form.admission_session}
                    onChange={(e) => setForm({ ...form, admission_session: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-700"
                  />
                  <p className="text-xs text-gray-400 mt-1">Pre-filled when admitting new students.</p>
                </div>

                {updatedAt && (
                  <p className="text-xs text-gray-400">
                    Last updated: {new Date(updatedAt).toLocaleString()}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Academic Settings'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminSettings
