const bcrypt = require('bcryptjs')
const pool = require('../config/db')

const VALID_LEVELS = [100, 200, 300, 400, 500, 600]
const VALID_STAFF_ROLES = ['lecturer', 'hod', 'dean', 'bursar', 'staff']
const SESSION_PATTERN = /^\d{4}\/\d{4}$/

// GET /api/admin/departments
const getAllDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.id, d.department_name, d.department_code, f.faculty_name
       FROM departments d
       JOIN faculties f ON d.faculty_id = f.id
       ORDER BY d.department_name ASC`
    )
    res.json({ departments: result.rows })
  } catch (error) {
    console.error('Admin get departments error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/admin/courses
const getCourses = async (req, res) => {
  try {
    const { search, level, department } = req.query
    const params = []
    let query = `SELECT id, code, title, credit_units, level, department, is_compulsory, semester
                 FROM courses
                 WHERE 1=1`

    if (search) {
      params.push(`%${search}%`)
      query += ` AND (code ILIKE $${params.length} OR title ILIKE $${params.length})`
    }
    if (level) {
      params.push(Number(level))
      query += ` AND level = $${params.length}`
    }
    if (department) {
      params.push(department)
      query += ` AND department = $${params.length}`
    }

    query += ` ORDER BY level ASC, code ASC`
    const result = await pool.query(query, params)
    res.json({ courses: result.rows, total: result.rows.length })
  } catch (error) {
    console.error('Admin get courses error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/admin/courses
const createCourse = async (req, res) => {
  try {
    const { code, title, credit_units, level, department, is_compulsory = true, semester = 1 } = req.body

    if (!code || !title || !credit_units || !level || !department) {
      return res.status(400).json({ message: 'code, title, credit_units, level, and department are required' })
    }

    const unitsNum = Number(credit_units)
    const levelNum = Number(level)
    const semNum = semester === null || semester === '' ? null : Number(semester)

    if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 12) {
      return res.status(400).json({ message: 'credit_units must be an integer between 1 and 12' })
    }
    if (!VALID_LEVELS.includes(levelNum)) {
      return res.status(400).json({ message: 'level must be one of 100, 200, 300, 400, 500, 600' })
    }
    if (semNum !== null && ![1, 2].includes(semNum)) {
      return res.status(400).json({ message: 'semester must be 1 or 2' })
    }

    const result = await pool.query(
      `INSERT INTO courses (code, title, credit_units, level, department, is_compulsory, semester)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [String(code).trim().toUpperCase(), String(title).trim(), unitsNum, levelNum, String(department).trim(), Boolean(is_compulsory), semNum]
    )

    res.status(201).json({
      message: 'Course created successfully',
      course: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'A course with this code already exists' })
    }
    console.error('Admin create course error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// PUT /api/admin/courses/:id
const updateCourse = async (req, res) => {
  try {
    const courseId = Number(req.params.id)
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({ message: 'Invalid course id' })
    }

    const { code, title, credit_units, level, department, is_compulsory = true, semester = 1 } = req.body

    if (!code || !title || !credit_units || !level || !department) {
      return res.status(400).json({ message: 'code, title, credit_units, level, and department are required' })
    }

    const unitsNum = Number(credit_units)
    const levelNum = Number(level)
    const semNum = semester === null || semester === '' ? null : Number(semester)

    if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 12) {
      return res.status(400).json({ message: 'credit_units must be an integer between 1 and 12' })
    }
    if (!VALID_LEVELS.includes(levelNum)) {
      return res.status(400).json({ message: 'level must be one of 100, 200, 300, 400, 500, 600' })
    }
    if (semNum !== null && ![1, 2].includes(semNum)) {
      return res.status(400).json({ message: 'semester must be 1 or 2' })
    }

    const result = await pool.query(
      `UPDATE courses
       SET code = $1, title = $2, credit_units = $3, level = $4,
           department = $5, is_compulsory = $6, semester = $7
       WHERE id = $8
       RETURNING *`,
      [String(code).trim().toUpperCase(), String(title).trim(), unitsNum, levelNum, String(department).trim(), Boolean(is_compulsory), semNum, courseId]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Course not found' })
    }

    res.json({
      message: 'Course updated successfully',
      course: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'A course with this code already exists' })
    }
    console.error('Admin update course error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// DELETE /api/admin/courses/:id
const deleteCourse = async (req, res) => {
  try {
    const courseId = Number(req.params.id)
    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({ message: 'Invalid course id' })
    }

    const result = await pool.query('DELETE FROM courses WHERE id = $1 RETURNING id', [courseId])
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Course not found' })
    }

    res.json({ message: 'Course deleted successfully' })
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({ message: 'Cannot delete course with existing student registrations or results' })
    }
    console.error('Admin delete course error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/admin/fees
const getFees = async (req, res) => {
  try {
    const { session, level, department } = req.query
    const params = []
    let query = `SELECT id, level, session, department, fee_type, amount, is_compulsory
                 FROM fee_structures
                 WHERE 1=1`

    if (session) {
      params.push(session)
      query += ` AND session = $${params.length}`
    }
    if (level) {
      params.push(Number(level))
      query += ` AND level = $${params.length}`
    }
    if (department === '__general__') {
      query += ` AND department IS NULL`
    } else if (department) {
      params.push(department)
      query += ` AND department = $${params.length}`
    }

    query += ` ORDER BY session DESC, level ASC, department ASC NULLS FIRST, fee_type ASC`
    const result = await pool.query(query, params)
    const totalAmount = result.rows.reduce((sum, f) => sum + parseFloat(f.amount), 0)

    res.json({
      fees: result.rows,
      total_amount: totalAmount
    })
  } catch (error) {
    console.error('Admin get fees error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/admin/fees
const createFee = async (req, res) => {
  try {
    const { level, session, department, fee_type, amount, is_compulsory = true } = req.body

    if (!level || !session || !fee_type || amount === undefined || amount === '') {
      return res.status(400).json({ message: 'level, session, fee_type, and amount are required' })
    }

    const levelNum = Number(level)
    const amountNum = Number(amount)
    const normalizedDept = department && String(department).trim() !== '' ? String(department).trim() : null

    if (!VALID_LEVELS.includes(levelNum)) {
      return res.status(400).json({ message: 'level must be one of 100, 200, 300, 400, 500, 600' })
    }
    if (!SESSION_PATTERN.test(String(session))) {
      return res.status(400).json({ message: 'session must use YYYY/YYYY format' })
    }
    if (Number.isNaN(amountNum) || amountNum < 0) {
      return res.status(400).json({ message: 'amount must be a valid non-negative number' })
    }

    const result = await pool.query(
      `INSERT INTO fee_structures (level, session, department, fee_type, amount, is_compulsory)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [levelNum, String(session).trim(), normalizedDept, String(fee_type).trim(), amountNum, Boolean(is_compulsory)]
    )

    res.status(201).json({
      message: 'Fee item created successfully',
      fee: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'This fee item already exists for the selected level, session, and department' })
    }
    console.error('Admin create fee error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// PUT /api/admin/fees/:id
const updateFee = async (req, res) => {
  try {
    const feeId = Number(req.params.id)
    if (!Number.isInteger(feeId) || feeId <= 0) {
      return res.status(400).json({ message: 'Invalid fee id' })
    }

    const { level, session, department, fee_type, amount, is_compulsory = true } = req.body

    if (!level || !session || !fee_type || amount === undefined || amount === '') {
      return res.status(400).json({ message: 'level, session, fee_type, and amount are required' })
    }

    const levelNum = Number(level)
    const amountNum = Number(amount)
    const normalizedDept = department && String(department).trim() !== '' ? String(department).trim() : null

    if (!VALID_LEVELS.includes(levelNum)) {
      return res.status(400).json({ message: 'level must be one of 100, 200, 300, 400, 500, 600' })
    }
    if (!SESSION_PATTERN.test(String(session))) {
      return res.status(400).json({ message: 'session must use YYYY/YYYY format' })
    }
    if (Number.isNaN(amountNum) || amountNum < 0) {
      return res.status(400).json({ message: 'amount must be a valid non-negative number' })
    }

    const result = await pool.query(
      `UPDATE fee_structures
       SET level = $1, session = $2, department = $3, fee_type = $4, amount = $5, is_compulsory = $6
       WHERE id = $7
       RETURNING *`,
      [levelNum, String(session).trim(), normalizedDept, String(fee_type).trim(), amountNum, Boolean(is_compulsory), feeId]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Fee item not found' })
    }

    res.json({
      message: 'Fee item updated successfully',
      fee: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'This fee item already exists for the selected level, session, and department' })
    }
    console.error('Admin update fee error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// DELETE /api/admin/fees/:id
const deleteFee = async (req, res) => {
  try {
    const feeId = Number(req.params.id)
    if (!Number.isInteger(feeId) || feeId <= 0) {
      return res.status(400).json({ message: 'Invalid fee id' })
    }

    const result = await pool.query('DELETE FROM fee_structures WHERE id = $1 RETURNING id', [feeId])
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Fee item not found' })
    }

    res.json({ message: 'Fee item deleted successfully' })
  } catch (error) {
    console.error('Admin delete fee error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/admin/staff
const getStaff = async (req, res) => {
  try {
    const { search, department, role } = req.query
    const params = []
    let query = `
      SELECT
        s.id,
        s.user_id,
        s.staff_id,
        s.department,
        s.faculty,
        s.rank,
        s.qualification,
        u.full_name,
        u.email,
        u.phone,
        u.role,
        u.is_active,
        u.first_login,
        u.created_at
      FROM staff s
      JOIN users u ON s.user_id = u.id
      WHERE 1=1
    `

    if (search) {
      params.push(`%${search}%`)
      query += ` AND (u.full_name ILIKE $${params.length} OR s.staff_id ILIKE $${params.length} OR u.email ILIKE $${params.length})`
    }
    if (department) {
      params.push(department)
      query += ` AND s.department = $${params.length}`
    }
    if (role) {
      params.push(role)
      query += ` AND u.role = $${params.length}`
    }

    query += ` ORDER BY s.staff_id ASC`
    const result = await pool.query(query, params)
    res.json({ staff: result.rows, total: result.rows.length })
  } catch (error) {
    console.error('Admin get staff error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/admin/staff
const createStaff = async (req, res) => {
  const {
    full_name,
    email,
    phone,
    staff_id,
    department,
    faculty,
    role = 'lecturer',
    rank,
    qualification
  } = req.body

  if (!full_name || !email || !department || !faculty || !role) {
    return res.status(400).json({ message: 'full_name, email, department, faculty, and role are required' })
  }

  if (!VALID_STAFF_ROLES.includes(role)) {
    return res.status(400).json({ message: `role must be one of: ${VALID_STAFF_ROLES.join(', ')}` })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    let finalStaffId = staff_id && String(staff_id).trim() !== ''
      ? String(staff_id).trim().toUpperCase()
      : null

    if (!finalStaffId) {
      const year = new Date().getFullYear()
      const lockKey = `STAFF/${year}`
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [lockKey])
      const lastRes = await client.query(
        `SELECT COALESCE(MAX(CAST(SPLIT_PART(staff_id, '/', 3) AS INTEGER)), 0) AS max_serial
         FROM staff
         WHERE staff_id LIKE $1
         AND SPLIT_PART(staff_id, '/', 3) ~ '^[0-9]+$'`,
        [`STAFF/${year}/%`]
      )
      const nextSerial = Number(lastRes.rows[0].max_serial) + 1
      finalStaffId = `STAFF/${year}/${String(nextSerial).padStart(3, '0')}`
    }

    const passwordHash = await bcrypt.hash(finalStaffId, 10)

    const userRes = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active, first_login)
       VALUES ($1, $2, $3, $4, $5, true, true)
       RETURNING id`,
      [String(full_name).trim(), String(email).trim(), phone || null, passwordHash, role]
    )

    const userId = userRes.rows[0].id

    const staffRes = await client.query(
      `INSERT INTO staff (user_id, staff_id, department, faculty, rank, qualification)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, finalStaffId, String(department).trim(), String(faculty).trim(), rank || null, qualification || null]
    )

    await client.query('COMMIT')

    res.status(201).json({
      message: 'Staff account created successfully',
      staff_id: finalStaffId,
      staff: {
        ...staffRes.rows[0],
        full_name: String(full_name).trim(),
        email: String(email).trim(),
        phone: phone || null,
        role,
        is_active: true,
        first_login: true
      }
    })
  } catch (error) {
    await client.query('ROLLBACK')
    if (error.code === '23505') {
      return res.status(409).json({ message: 'A user with this email or staff ID already exists' })
    }
    console.error('Admin create staff error:', error)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
}

// PUT /api/admin/staff/:id
const updateStaff = async (req, res) => {
  const staffTableId = Number(req.params.id)
  if (!Number.isInteger(staffTableId) || staffTableId <= 0) {
    return res.status(400).json({ message: 'Invalid staff id' })
  }

  const { full_name, phone, department, faculty, role, rank, qualification } = req.body
  if (!full_name || !department || !faculty || !role) {
    return res.status(400).json({ message: 'full_name, department, faculty, and role are required' })
  }
  if (!VALID_STAFF_ROLES.includes(role)) {
    return res.status(400).json({ message: `role must be one of: ${VALID_STAFF_ROLES.join(', ')}` })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const staffRes = await client.query(
      `UPDATE staff
       SET department = $1, faculty = $2, rank = $3, qualification = $4
       WHERE id = $5
       RETURNING *`,
      [String(department).trim(), String(faculty).trim(), rank || null, qualification || null, staffTableId]
    )

    if (staffRes.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Staff member not found' })
    }

    const userId = staffRes.rows[0].user_id
    await client.query(
      `UPDATE users
       SET full_name = $1, phone = $2, role = $3
       WHERE id = $4`,
      [String(full_name).trim(), phone || null, role, userId]
    )

    await client.query('COMMIT')
    res.json({
      message: 'Staff account updated successfully',
      staff: staffRes.rows[0]
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Admin update staff error:', error)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
}

// POST /api/admin/staff/toggle
const toggleStaffStatus = async (req, res) => {
  try {
    const { user_id, is_active } = req.body

    if (!user_id || typeof is_active !== 'boolean') {
      return res.status(400).json({ message: 'user_id and boolean is_active are required' })
    }

    if (Number(user_id) === Number(req.user.id)) {
      return res.status(400).json({ message: 'Cannot change status of your own account' })
    }

    const result = await pool.query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2 AND role = ANY($3::text[])
       RETURNING id`,
      [is_active, user_id, VALID_STAFF_ROLES]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Staff account not found' })
    }

    res.json({ message: `Staff account ${is_active ? 'activated' : 'deactivated'} successfully` })
  } catch (error) {
    console.error('Admin toggle staff status error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getAllDepartments,
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getFees,
  createFee,
  updateFee,
  deleteFee,
  getStaff,
  createStaff,
  updateStaff,
  toggleStaffStatus
}
