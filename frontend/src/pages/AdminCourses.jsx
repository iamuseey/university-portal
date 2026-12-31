import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { adminLinks } from '../links'
import { apiFetch } from '../api'

const EMPTY_FORM = {
  code: '',
  title: '',
  credit_units: 3,
  level: 100,
  department: '',
  semester: 1,
  is_compulsory: true
}

function AdminCourses() {
  const [admin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin'))
    } catch {
      return null
    }
  })
  const [courses, setCourses] = useState([])
  const [departments, setDepartments] = useState([])
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const navigate = useNavigate()

  const loadCourses = async (nextSearch = search, nextLevel = levelFilter, nextDept = deptFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (nextSearch.trim()) params.set('search', nextSearch.trim())
      if (nextLevel) params.set('level', nextLevel)
      if (nextDept) params.set('department', nextDept)

      const res = await apiFetch(`/api/admin/courses?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load courses')
      setCourses(data.courses || [])
    } catch (err) {
      setError(err.message || 'Failed to load courses')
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
        const [deptRes, coursesRes] = await Promise.all([
          apiFetch('/api/admin/departments'),
          apiFetch('/api/admin/courses')
        ])
        if (deptRes.ok) {
          const deptData = await deptRes.json()
          setDepartments(deptData.departments || [])
        }
        if (coursesRes.ok) {
          const coursesData = await coursesRes.json()
          setCourses(coursesData.courses || [])
        } else {
          setError('Failed to load courses')
        }
      } catch {
        setError('Failed to load course data')
      }
      setLoading(false)
    }

    init()
  }, [navigate, admin])

  const departmentOptions = [
    ...departments.map((d) => d.department_name),
    'General Studies'
  ]

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  const handleEdit = (course) => {
    setEditingId(course.id)
    setForm({
      code: course.code,
      title: course.title,
      credit_units: course.credit_units,
      level: course.level,
      department: course.department,
      semester: course.semester || 1,
      is_compulsory: Boolean(course.is_compulsory)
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
      const path = editingId ? `/api/admin/courses/${editingId}` : '/api/admin/courses'
      const method = editingId ? 'PUT' : 'POST'
      const res = await apiFetch(path, {
        method,
        body: JSON.stringify({
          ...form,
          credit_units: Number(form.credit_units),
          level: Number(form.level),
          semester: Number(form.semester)
        })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to save course')
      } else {
        setMessage(data.message || 'Course saved')
        resetForm()
        await loadCourses()
      }
    } catch {
      setError('Failed to save course')
    }
    setSaving(false)
  }

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete ${course.code} — ${course.title}?`)) return
    setMessage('')
    setError('')

    try {
      const res = await apiFetch(`/api/admin/courses/${course.id}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Failed to delete course')
      } else {
        setMessage(`${course.code} deleted successfully.`)
        if (editingId === course.id) resetForm()
        await loadCourses()
      }
    } catch {
      setError('Failed to delete course')
    }
  }

  if (!admin) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar role="admin" user={admin.full_name} links={adminLinks} />

      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Course Management</h1>
          <p className="text-sm text-gray-500">Create, edit, and organize courses available for student registration.</p>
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
          {/* Courses Table */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Search code or title..."
                value={search}
                onChange={(e) => {
                  const val = e.target.value
                  setSearch(val)
                  loadCourses(val, levelFilter, deptFilter)
                }}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-700"
              />
              <select
                value={levelFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setLevelFilter(val)
                  loadCourses(search, val, deptFilter)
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
                  loadCourses(search, levelFilter, val)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">All Departments</option>
                {departmentOptions.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                    <th className="text-left p-3">Course</th>
                    <th className="text-left p-3">Department</th>
                    <th className="text-center p-3">Level</th>
                    <th className="text-center p-3">Units</th>
                    <th className="text-center p-3">Type</th>
                    <th className="text-center p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {loading ? (
                    <tr><td colSpan="6" className="text-center py-8 text-gray-400">Loading courses...</td></tr>
                  ) : courses.length === 0 ? (
                    <tr><td colSpan="6" className="text-center py-8 text-gray-400">No courses found</td></tr>
                  ) : (
                    courses.map((course) => (
                      <tr key={course.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <p className="font-bold text-gray-800">{course.code}</p>
                          <p className="text-xs text-gray-500">{course.title}</p>
                        </td>
                        <td className="p-3 text-xs text-gray-600">{course.department}</td>
                        <td className="p-3 text-center text-gray-700">{course.level}L</td>
                        <td className="p-3 text-center text-gray-700">{course.credit_units}</td>
                        <td className="p-3 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            course.is_compulsory ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {course.is_compulsory ? 'Core' : 'Elective'}
                          </span>
                        </td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleEdit(course)}
                            className="text-xs font-semibold text-blue-700 hover:underline mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(course)}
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

          {/* Add / Edit Course Form */}
          <div className="bg-white rounded-xl shadow p-6 self-start">
            <h2 className="font-bold text-gray-800 mb-4">
              {editingId ? 'Edit Course' : 'Add New Course'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Course Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSC301"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-gray-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Credit Units</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    required
                    value={form.credit_units}
                    onChange={(e) => setForm({ ...form, credit_units: e.target.value })}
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
                <label className="block text-xs font-semibold text-gray-600 mb-1">Department</label>
                <select
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select department</option>
                  {departmentOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Semester</label>
                <select
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value={1}>Semester 1</option>
                  <option value={2}>Semester 2</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_compulsory}
                  onChange={(e) => setForm({ ...form, is_compulsory: e.target.checked })}
                />
                Compulsory (Core) course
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
                  {saving ? 'Saving...' : editingId ? 'Update Course' : 'Add Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminCourses
