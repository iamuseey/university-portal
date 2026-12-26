const pool = require('../config/db')

const DEFAULT_SETTINGS = {
  current_session: '2025/2026',
  current_semester: 1,
  admission_session: '2026/2027'
}

const getCurrentSettings = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT current_session, current_semester, admission_session, updated_at
       FROM system_settings
       WHERE id = 1`
    )

    if (result.rows.length === 0) {
      return res.json(DEFAULT_SETTINGS)
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Get settings error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

const updateCurrentSettings = async (req, res) => {
  try {
    const { current_session, current_semester, admission_session } = req.body
    const sessionPattern = /^\d{4}\/\d{4}$/

    if (!sessionPattern.test(String(current_session || ''))) {
      return res.status(400).json({ message: 'current_session must use YYYY/YYYY format' })
    }

    const semesterNum = Number(current_semester)
    if (![1, 2].includes(semesterNum)) {
      return res.status(400).json({ message: 'current_semester must be 1 or 2' })
    }

    const nextAdmissionSession = admission_session || current_session
    if (!sessionPattern.test(String(nextAdmissionSession))) {
      return res.status(400).json({ message: 'admission_session must use YYYY/YYYY format' })
    }

    const result = await pool.query(
      `INSERT INTO system_settings (id, current_session, current_semester, admission_session, updated_at)
       VALUES (1, $1, $2, $3, NOW())
       ON CONFLICT (id)
       DO UPDATE SET
         current_session = EXCLUDED.current_session,
         current_semester = EXCLUDED.current_semester,
         admission_session = EXCLUDED.admission_session,
         updated_at = NOW()
       RETURNING current_session, current_semester, admission_session, updated_at`,
      [current_session, semesterNum, nextAdmissionSession]
    )

    res.json({
      message: 'Academic settings updated successfully',
      settings: result.rows[0]
    })
  } catch (error) {
    console.error('Update settings error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

const getFaculties = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, faculty_name
       FROM faculties
       ORDER BY faculty_name`
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get faculties error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

const getDepartments = async (req, res) => {
  try {
    const { facultyId } = req.params

    const result = await pool.query(
      `SELECT id, department_name, department_code
       FROM departments
       WHERE faculty_id = $1
       ORDER BY department_name`,
      [facultyId]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get departments error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

const getPrograms = async (req, res) => {
  try {
    const { departmentId } = req.params

    const result = await pool.query(
      `SELECT id, program_name, degree, duration
       FROM programs
       WHERE department_id = $1
       ORDER BY program_name`,
      [departmentId]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get programs error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

const generateMatricNumber = async (req, res) => {
  try {
    const { departmentId, session } = req.query

    if (!departmentId || !session) {
      return res.status(400).json({
        message: 'Department and session are required'
      })
    }

    const sessionYear = String(session).split('/')[0]

    const deptResult = await pool.query(
      `SELECT department_code
       FROM departments
       WHERE id = $1`,
      [departmentId]
    )

    if (deptResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Department not found'
      })
    }

    const code = deptResult.rows[0].department_code

    const result = await pool.query(
      `SELECT COALESCE(MAX(CAST(SPLIT_PART(matric_no, '/', 3) AS INTEGER)), 0) AS max_serial
       FROM students
       WHERE matric_no LIKE $1
       AND SPLIT_PART(matric_no, '/', 3) ~ '^[0-9]+$'`,
      [`${code}/${sessionYear}/%`]
    )

    const nextNumber = Number(result.rows[0].max_serial) + 1
    const matricNo = `${code}/${sessionYear}/${String(nextNumber).padStart(3, '0')}`

    res.json({ matric_no: matricNo })
  } catch (error) {
    console.error('Generate matric error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getCurrentSettings,
  updateCurrentSettings,
  getFaculties,
  getDepartments,
  getPrograms,
  generateMatricNumber
}