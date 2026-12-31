import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { staffLinks, hodLinks } from '../links'
import { apiFetch, fetchAcademicSettings, DEFAULT_ACADEMIC_SETTINGS, HOD_ROLES } from '../api'

function ClassList() {
  const [staff] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staff'))
    } catch {
      return null
    }
  })
  const [session, setSession] = useState(DEFAULT_ACADEMIC_SETTINGS.current_session)
  const [semester, setSemester] = useState(DEFAULT_ACADEMIC_SETTINGS.current_semester)
  const [level, setLevel] = useState('300')
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const loadCourses = async (targetLevel) => {
    if (!staff) return
    setLoadingCourses(true)
    setError('')
    try {
      const res = await apiFetch(
        `/api/courses/available?level=${encodeURIComponent(targetLevel)}&department=${encodeURIComponent(staff.department)}`
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load courses')
      setCourses(data.courses || [])
    } catch (err) {
      setError(err.message || 'Failed to load courses')
      setCourses([])
    }
    setLoadingCourses(false)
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
        const res = await apiFetch(
          `/api/courses/available?level=300&department=${encodeURIComponent(staff.department)}`
        )
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load courses')
        setCourses(data.courses || [])
      } catch (err) {
        setError(err.message || 'Failed to load courses')
        setCourses([])
      }
      setLoadingCourses(false)
    }
    init()
  }, [navigate, staff])

  const handleSelectCourse = async (course) => {
    setSelectedCourse(course)
    setSearch('')
    setLoadingStudents(true)
    setError('')
    try {
      const params = new URLSearchParams({
        course_id: String(course.id),
        session,
        semester: String(semester)
      })
      const res = await apiFetch(`/api/scores/students?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load class list')
      setStudents(data.students || [])
    } catch (err) {
      setError(err.message || 'Failed to load class list')
      setStudents([])
    }
    setLoadingStudents(false)
  }

  if (!staff) return null

  const isHod = HOD_ROLES.includes(staff.role)
  const filtered = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.matric_no.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="print:hidden">
        <Navbar role={isHod ? 'hod' : 'staff'} user={staff.full_name} links={isHod ? hodLinks : staffLinks} />
      </div>

      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 print:mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Class List</h1>
            <p className="text-sm text-gray-500">
              {staff.department} • {session} Semester {semester}
            </p>
          </div>
          {selectedCourse && (
            <button
              onClick={() => window.print()}
              className="print:hidden bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Print Class List
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Course Picker */}
          <div className="print:hidden bg-white rounded-xl shadow overflow-hidden self-start">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between gap-2">
              <h2 className="font-bold text-gray-800 text-sm">Courses</h2>
              <select
                value={level}
                onChange={(e) => {
                  const nextLevel = e.target.value
                  setLevel(nextLevel)
                  setSelectedCourse(null)
                  setStudents([])
                  loadCourses(nextLevel)
                }}
                className="border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white"
              >
                {[100, 200, 300, 400, 500].map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}L</option>
                ))}
              </select>
            </div>
            {loadingCourses ? (
              <p className="p-6 text-center text-gray-400 text-sm">Loading courses...</p>
            ) : courses.length === 0 ? (
              <p className="p-6 text-center text-gray-500 text-sm">No courses found for {level}L.</p>
            ) : (
              <div className="divide-y">
                {courses.map((course) => (
                  <button
                    key={course.id}
                    onClick={() => handleSelectCourse(course)}
                    className={`w-full text-left p-4 transition ${
                      selectedCourse?.id === course.id ? 'bg-green-50 border-l-4 border-green-600' : 'hover:bg-gray-50'
                    }`}
                  >
                    <p className="font-bold text-gray-800 text-sm">{course.code}</p>
                    <p className="text-xs text-gray-500">{course.title} • {course.credit_units} units</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Registered Students */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
            {!selectedCourse ? (
              <div className="p-12 text-center text-gray-400">
                <p className="text-4xl mb-3">📋</p>
                <p className="text-sm">Select a course on the left to view registered students.</p>
              </div>
            ) : (
              <div>
                <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-gray-800">
                      {selectedCourse.code} — {selectedCourse.title}
                    </h2>
                    <p className="text-xs text-gray-500">{filtered.length} registered student{filtered.length === 1 ? '' : 's'}</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Search name or matric..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="print:hidden border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                  />
                </div>
                {loadingStudents ? (
                  <p className="p-8 text-center text-gray-400 text-sm">Loading students...</p>
                ) : filtered.length === 0 ? (
                  <p className="p-8 text-center text-gray-500 text-sm">No registered students found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-gray-50 text-xs font-semibold text-gray-600">
                          <th className="text-center p-3 w-12">#</th>
                          <th className="text-left p-3">Student Name</th>
                          <th className="text-left p-3">Matric No</th>
                          <th className="text-center p-3">Score Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filtered.map((s, idx) => (
                          <tr key={s.student_id} className="hover:bg-gray-50">
                            <td className="p-3 text-center text-gray-500">{idx + 1}</td>
                            <td className="p-3 font-medium text-gray-800">{s.full_name}</td>
                            <td className="p-3 text-gray-600">{s.matric_no}</td>
                            <td className="p-3 text-center">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${
                                s.result_status === 'approved'
                                  ? 'bg-green-100 text-green-700'
                                  : s.result_status === 'submitted'
                                    ? 'bg-yellow-100 text-yellow-700'
                                    : s.result_status === 'pending'
                                      ? 'bg-blue-100 text-blue-700'
                                      : 'bg-gray-100 text-gray-500'
                              }`}>
                                {s.result_status || 'not entered'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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

export default ClassList
