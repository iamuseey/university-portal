import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { adminLinks } from '../links'
import { apiFetch, fetchAcademicSettings, DEFAULT_ACADEMIC_SETTINGS } from '../api'

const formatNGN = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(Number(amount) || 0)

function AdminFees() {
  const [admin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin'))
    } catch {
      return null
    }
  })
  const [fees, setFees] = useState([])
  const [totalAmount, setTotalAmount] = useState(0)
  const [departments, setDepartments] = useState([])
  const [defaultSession, setDefaultSession] = useState(DEFAULT_ACADEMIC_SETTINGS.current_session)
  const [sessionFilter, setSessionFilter] = useState(DEFAULT_ACADEMIC_SETTINGS.current_session)
  const [levelFilter, setLevelFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [form, setForm] = useState({
    fee_type: '',
    level: 300,
    session: DEFAULT_ACADEMIC_SETTINGS.current_session,
    department: '',
    amount: '',
    is_compulsory: true
  })
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const navigate = useNavigate()

  const loadFees = async (nextSession = sessionFilter, nextLevel = levelFilter, nextDept = deptFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (nextSession.trim()) params.set('session', nextSession.trim())
      if (nextLevel) params.set('level', nextLevel)
      if (nextDept) params.set('department', nextDept)

      const res = await apiFetch(`/api/admin/fees?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load fees')
      setFees(data.fees || [])
      setTotalAmount(data.total_amount || 0)
    } catch (err) {
      setError(err.message || 'Failed to load fee structures')
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!admin) {
      navigate('/admin/login')
      return
    }
    if (admin.first_login) {
      navigate('/change-password')
      return
    }

    const init = async () => {
      try {
        const [settings, deptRes] = await Promise.all([
          fetchAcademicSettings(),
          apiFetch('/api/admin/departments')
        ])
        setDefaultSession(settings.current_session)
        setSessionFilter(settings.current_session)
        setForm((prev) => ({ ...prev, session: settings.current_session }))
        if (deptRes.ok) {
          const deptData = await deptRes.json()
          setDepartments(deptData.departments || [])
        }
        const params = new URLSearchParams({ session: settings.current_session })
        const feesRes = await apiFetch(`/api/admin/fees?${params.toString()}`)
        if (feesRes.ok) {
          const feesData = await feesRes.json()
          setFees(feesData.fees || [])
          setTotalAmount(feesData.total_amount || 0)
        } else {
          setError('Failed to load fee structures')
        }
      } catch {
        setError('Failed to load fee data')
      }
      setLoading(false)
    }

    init()
  }, [navigate, admin])

  const resetForm = () => {
    setForm({
      fee_type: '',
      level: 300,
      session: defaultSession,
      department: '',
      amount: '',
      is_compulsory: true
    })
    setEditingId(null)
  }

  const handleEdit = (fee) => {
    setEditingId(fee.id)
    setForm({
      fee_type: fee.fee_type,
      level: fee.level,
      session: fee.session,
      department: fee.department || '',
      amount: fee.amount,
      is_compulsory: Boolean(fee.is_compulsory)
    })
    setMessage('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const path = editingId ? `/api/admin/fees/${editingId}` : '/api/admin/fees'
      const method = editingId ? 'PUT' : 'POST'
      const res = await apiFetch(path, {
        method,
        body: JSON.stringify({
          ...form,
          level: Number(form.level),
          amount: Number(form.amount),
          department: form.department || null
        })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to save fee item')
      } else {
        setMessage(data.message || 'Fee item saved')
        resetForm()
        await loadFees()
      }
    } catch {
      setError('Failed to save fee item')
    }
    setSaving(false)
  }

  const handleDelete = async (fee) => {
    if (!window.confirm(`Delete "${fee.fee_type}" (${fee.level}L — ${fee.session})?`)) return
    setMessage('')
    setError('')

    try {
      const res = await apiFetch(`/api/admin/fees/${fee.id}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to delete fee item')
      } else {
        setMessage('Fee item deleted successfully.')
        if (editingId === fee.id) resetForm()
        await loadFees()
      }
    } catch {
      setError('Failed to delete fee item')
    }
  }

  if (!admin) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="admin" user={admin.full_name} links={adminLinks} />

      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Fee Management</h1>
            <p className="text-sm text-gray-500">Configure tuition and departmental fees per level and session.</p>
          </div>
          <div className="bg-white rounded-xl shadow px-4 py-2 text-right">
            <p className="text-xs text-gray-500">Filtered Total ({fees.length} items)</p>
            <p className="text-lg font-bold text-green-700">{formatNGN(totalAmount)}</p>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Fees Table */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Session (e.g. 2025/2026)"
                value={sessionFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setSessionFilter(val)
                  loadFees(val, levelFilter, deptFilter)
                }}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-700"
              />
              <select
                value={levelFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setLevelFilter(val)
                  loadFees(sessionFilter, val, deptFilter)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">All Levels</option>
                {[100, 200, 300, 400, 500].map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}L</option>
                ))}
              </select>
              <select
                value={deptFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setDeptFilter(val)
                  loadFees(sessionFilter, levelFilter, val)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">All Fees</option>
                <option value="__general__">General (All Depts)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.department_name}>{d.department_name}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                    <th className="text-left p-3">Fee Item</th>
                    <th className="text-left p-3">Scope</th>
                    <th className="text-center p-3">Session</th>
                    <th className="text-center p-3">Level</th>
                    <th className="text-right p-3">Amount</th>
                    <th className="text-center p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {loading ? (
                    <tr><td colSpan="6" className="text-center py-8 text-gray-400">Loading fee structures...</td></tr>
                  ) : fees.length === 0 ? (
                    <tr><td colSpan="6" className="text-center py-8 text-gray-400">No fee items found</td></tr>
                  ) : (
                    fees.map((fee) => (
                      <tr key={fee.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <p className="font-semibold text-gray-800">{fee.fee_type}</p>
                          <span className={`text-xs ${fee.is_compulsory ? 'text-blue-700' : 'text-gray-500'}`}>
                            {fee.is_compulsory ? 'Compulsory' : 'Optional'}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-gray-600">{fee.department || 'All Departments'}</td>
                        <td className="p-3 text-center text-gray-700">{fee.session}</td>
                        <td className="p-3 text-center text-gray-700">{fee.level}L</td>
                        <td className="p-3 text-right font-semibold text-gray-800">{formatNGN(fee.amount)}</td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleEdit(fee)}
                            className="text-xs font-semibold text-blue-700 hover:underline mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(fee)}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add / Edit Fee Form */}
          <div className="bg-white rounded-xl shadow p-6 self-start">
            <h2 className="font-bold text-gray-800 mb-4">
              {editingId ? 'Edit Fee Item' : 'Add Fee Item'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Fee Type</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tuition Fee"
                  value={form.fee_type}
                  onChange={(e) => setForm({ ...form, fee_type: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Session</label>
                  <input
                    type="text"
                    required
                    placeholder="2025/2026"
                    value={form.session}
                    onChange={(e) => setForm({ ...form, session: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Level</label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {[100, 200, 300, 400, 500].map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}L</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Department (optional)</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.department_name}>{d.department_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (NGN)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="e.g. 85000"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_compulsory}
                  onChange={(e) => setForm({ ...form, is_compulsory: e.target.checked })}
                />
                Compulsory fee
              </label>

              <div className="flex gap-2 pt-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg text-sm font-semibold"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-gray-900 hover:bg-gray-800 text-white py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Fee' : 'Add Fee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminFees
