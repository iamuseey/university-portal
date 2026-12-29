import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { adminLinks } from '../links'
import { apiFetch } from '../api'

const ROLE_OPTIONS = [
  { value: 'lecturer', label: 'Lecturer' },
  { value: 'hod', label: 'HOD' },
  { value: 'dean', label: 'Dean' },
  { value: 'bursar', label: 'Bursar' },
  { value: 'staff', label: 'Staff' }
]

const ROLE_BADGES = {
  lecturer: 'bg-green-100 text-green-700',
  hod: 'bg-orange-100 text-orange-700',
  dean: 'bg-purple-100 text-purple-700',
  bursar: 'bg-blue-100 text-blue-700',
  staff: 'bg-gray-100 text-gray-700'
}

const EMPTY_FORM = {
  full_name: '',
  email: '',
  phone: '',
  staff_id: '',
  faculty: '',
  department: '',
  role: 'lecturer',
  rank: '',
  qualification: ''
}

function AdminStaff() {
  const [admin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin'))
    } catch {
      return null
    }
  })
  const [staffList, setStaffList] = useState([])
  const [departments, setDepartments] = useState([])
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const navigate = useNavigate()

  const loadStaff = async (nextSearch = search, nextDept = deptFilter, nextRole = roleFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (nextSearch.trim()) params.set('search', nextSearch.trim())
      if (nextDept) params.set('department', nextDept)
      if (nextRole) params.set('role', nextRole)

      const res = await apiFetch(`/api/admin/staff?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load staff')
      setStaffList(data.staff || [])
    } catch (err) {
      setError(err.message || 'Failed to load staff')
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
        const [deptRes, staffRes] = await Promise.all([
          apiFetch('/api/admin/departments'),
          apiFetch('/api/admin/staff')
        ])
        if (deptRes.ok) {
          const deptData = await deptRes.json()
          setDepartments(deptData.departments || [])
        }
        if (staffRes.ok) {
          const staffData = await staffRes.json()
          setStaffList(staffData.staff || [])
        } else {
          setError('Failed to load staff')
        }
      } catch {
        setError('Failed to load staff data')
      }
      setLoading(false)
    }

    init()
  }, [navigate, admin])

  const faculties = [...new Set(departments.map((d) => d.faculty_name))]
  const filteredDeptOptions = form.faculty
    ? departments.filter((d) => d.faculty_name === form.faculty)
    : departments

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  const handleEdit = (member) => {
    setEditingId(member.id)
    setForm({
      full_name: member.full_name || '',
      email: member.email || '',
      phone: member.phone || '',
      staff_id: member.staff_id || '',
      faculty: member.faculty || '',
      department: member.department || '',
      role: member.role || 'lecturer',
      rank: member.rank || '',
      qualification: member.qualification || ''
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
      const path = editingId ? `/api/admin/staff/${editingId}` : '/api/admin/staff'
      const method = editingId ? 'PUT' : 'POST'
      const res = await apiFetch(path, {
        method,
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to save staff member')
      } else {
        setMessage(
          editingId
            ? 'Staff account updated successfully.'
            : `Staff account created! Staff ID & default password: ${data.staff_id}`
        )
        resetForm()
        await loadStaff()
      }
    } catch {
      setError('Failed to save staff member')
    }
    setSaving(false)
  }

  const handleToggle = async (member) => {
    setMessage('')
    setError('')

    try {
      const res = await apiFetch('/api/admin/staff/toggle', {
        method: 'POST',
        body: JSON.stringify({
          user_id: member.user_id,
          is_active: !member.is_active
        })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to update status')
      } else {
        setMessage(data.message)
        await loadStaff()
      }
    } catch {
      setError('Failed to update status')
    }
  }

  if (!admin) return null

  const activeCount = staffList.filter((s) => s.is_active).length
  const inactiveCount = staffList.length - activeCount

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="admin" user={admin.full_name} links={adminLinks} />

      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Manage Staff</h1>
          <p className="text-sm text-gray-500">Create, edit, and activate/deactivate lecturers, HODs, deans, and bursars.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-blue-700">{staffList.length}</p>
            <p className="text-xs text-gray-500 mt-1">Total Staff</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-green-600">{activeCount}</p>
            <p className="text-xs text-gray-500 mt-1">Active</p>
          </div>
          <div className="bg-white rounded-xl shadow p-4 text-center">
            <p className="text-3xl font-bold text-red-500">{inactiveCount}</p>
            <p className="text-xs text-gray-500 mt-1">Inactive</p>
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
          {/* Staff Table */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Search name, staff ID, or email..."
                value={search}
                onChange={(e) => {
                  const val = e.target.value
                  setSearch(val)
                  loadStaff(val, deptFilter, roleFilter)
                }}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-700"
              />
              <select
                value={deptFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setDeptFilter(val)
                  loadStaff(search, val, roleFilter)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.department_name}>{d.department_name}</option>
                ))}
              </select>
              <select
                value={roleFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setRoleFilter(val)
                  loadStaff(search, deptFilter, val)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">All Roles</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                    <th className="text-left p-3">Staff Member</th>
                    <th className="text-left p-3">Department</th>
                    <th className="text-center p-3">Role</th>
                    <th className="text-center p-3">Status</th>
                    <th className="text-center p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {loading ? (
                    <tr><td colSpan="5" className="text-center py-8 text-gray-400">Loading staff...</td></tr>
                  ) : staffList.length === 0 ? (
                    <tr><td colSpan="5" className="text-center py-8 text-gray-400">No staff accounts found</td></tr>
                  ) : (
                    staffList.map((member) => (
                      <tr key={member.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <p className="font-bold text-gray-800">{member.full_name}</p>
                          <p className="text-xs text-gray-500">{member.staff_id} • {member.email}</p>
                        </td>
                        <td className="p-3">
                          <p className="text-xs text-gray-700 font-medium">{member.department}</p>
                          <p className="text-xs text-gray-400">{member.rank || member.faculty}</p>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold uppercase ${ROLE_BADGES[member.role] || ROLE_BADGES.staff}`}>
                            {member.role}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            member.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                          }`}>
                            {member.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleEdit(member)}
                            className="text-xs font-semibold text-blue-700 hover:underline mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggle(member)}
                            className={`text-xs font-semibold hover:underline ${
                              member.is_active ? 'text-red-600' : 'text-green-600'
                            }`}
                          >
                            {member.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add / Edit Staff Form */}
          <div className="bg-white rounded-xl shadow p-6 self-start">
            <h2 className="font-bold text-gray-800 mb-4">
              {editingId ? 'Edit Staff Member' : 'Add New Staff'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Fatima Musa"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              {!editingId && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      placeholder="name@university.edu.ng"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Staff ID (leave blank to auto-generate)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. STAFF/2026/001"
                      value={form.staff_id}
                      onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
                <input
                  type="text"
                  placeholder="080..."
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Faculty</label>
                <select
                  required
                  value={form.faculty}
                  onChange={(e) => setForm({ ...form, faculty: e.target.value, department: '' })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select faculty</option>
                  {faculties.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Department</label>
                <select
                  required
                  value={form.department}
                  onChange={(e) => {
                    const deptName = e.target.value
                    const match = departments.find((d) => d.department_name === deptName)
                    setForm({
                      ...form,
                      department: deptName,
                      faculty: match ? match.faculty_name : form.faculty
                    })
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select department</option>
                  {filteredDeptOptions.map((d) => (
                    <option key={d.id} value={d.department_name}>{d.department_name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Rank</label>
                  <input
                    type="text"
                    placeholder="Lecturer I"
                    value={form.rank}
                    onChange={(e) => setForm({ ...form, rank: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Qualification</label>
                  <input
                    type="text"
                    placeholder="Ph.D."
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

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
                  {saving ? 'Saving...' : editingId ? 'Update Staff' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminStaff
