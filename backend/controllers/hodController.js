const pool = require('../config/db')

const getHodDepartmentScope = async (user) => {
  if (user.role !== 'hod') return null
  const result = await pool.query(
    'SELECT department FROM staff WHERE user_id = $1',
    [user.id]
  )
  return result.rows[0]?.department || null
}

// GET /api/hod/students
const getDepartmentStudents = async (req, res) => {
  try {
    const { search, level } = req.query
    const hodDept = await getHodDepartmentScope(req.user)

    if (req.user.role === 'hod' && !hodDept) {
      return res.status(403).json({ message: 'HOD department profile not found' })
    }

    const params = []
    let query = `
      SELECT
        s.id,
        s.matric_no,
        s.level,
        s.cgpa,
        s.academic_status,
        s.admission_session,
        d.department_name AS department,
        f.faculty_name AS faculty,
        p.program_name AS program,
        u.full_name,
        u.email,
        u.phone,
        u.is_active
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN departments d ON s.department_id = d.id
      JOIN faculties f ON s.faculty_id = f.id
      JOIN programs p ON s.program_id = p.id
      WHERE 1=1
    `

    if (hodDept) {
      params.push(hodDept)
      query += ` AND d.department_name = $${params.length}`
    }
    if (search) {
      params.push(`%${search}%`)
      query += ` AND (u.full_name ILIKE $${params.length} OR s.matric_no ILIKE $${params.length})`
    }
    if (level) {
      params.push(Number(level))
      query += ` AND s.level = $${params.length}`
    }

    query += ` ORDER BY s.level ASC, s.matric_no ASC`
    const result = await pool.query(query, params)

    res.json({
      department: hodDept || 'All Departments',
      students: result.rows,
      total: result.rows.length
    })
  } catch (error) {
    console.error('HOD get students error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/hod/lecturers
const getDepartmentLecturers = async (req, res) => {
  try {
    const { search } = req.query
    const hodDept = await getHodDepartmentScope(req.user)

    if (req.user.role === 'hod' && !hodDept) {
      return res.status(403).json({ message: 'HOD department profile not found' })
    }

    const params = []
    let query = `
      SELECT
        s.id,
        s.staff_id,
        s.department,
        s.faculty,
        s.rank,
        s.qualification,
        u.full_name,
        u.email,
        u.phone,
        u.role,
        u.is_active
      FROM staff s
      JOIN users u ON s.user_id = u.id
      WHERE 1=1
    `

    if (hodDept) {
      params.push(hodDept)
      query += ` AND s.department = $${params.length}`
    }
    if (search) {
      params.push(`%${search}%`)
      query += ` AND (u.full_name ILIKE $${params.length} OR s.staff_id ILIKE $${params.length} OR u.email ILIKE $${params.length})`
    }

    query += ` ORDER BY u.full_name ASC`
    const result = await pool.query(query, params)

    res.json({
      department: hodDept || 'All Departments',
      lecturers: result.rows,
      total: result.rows.length
    })
  } catch (error) {
    console.error('HOD get lecturers error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getDepartmentStudents,
  getDepartmentLecturers
}
