const pool = require('../config/db')
const { resolveStudentId } = require('../middleware/authMiddleware')

const DEFAULT_SETTINGS = {
  current_session: '2025/2026',
  current_semester: 1,
  admission_session: '2026/2027'
}

const getActiveSettings = async () => {
  const result = await pool.query(
    `SELECT current_session, current_semester, admission_session
     FROM system_settings
     WHERE id = 1`
  )
  if (result.rows.length === 0) return DEFAULT_SETTINGS
  return {
    current_session: result.rows[0].current_session,
    current_semester: Number(result.rows[0].current_semester),
    admission_session: result.rows[0].admission_session
  }
}

const classifyCGPA = (cgpa) => {
  if (cgpa >= 4.5) return 'First Class Honours'
  if (cgpa >= 3.5) return 'Second Class Upper'
  if (cgpa >= 2.4) return 'Second Class Lower'
  if (cgpa >= 1.5) return 'Third Class'
  return 'Pass'
}

// GET /api/dashboard/student
const getStudentDashboard = async (req, res) => {
  try {
    const resolved = await resolveStudentId(req)
    if (resolved.error) {
      return res.status(resolved.status).json({ message: resolved.error })
    }
    const studentId = resolved.studentId
    const settings = await getActiveSettings()
    const { current_session: session, current_semester: semester } = settings

    const studentRes = await pool.query(
      `SELECT s.level, d.department_name AS department
       FROM students s
       JOIN departments d ON s.department_id = d.id
       WHERE s.id = $1`,
      [studentId]
    )

    if (studentRes.rows.length === 0) {
      return res.status(404).json({ message: 'Student record not found' })
    }

    const { level, department } = studentRes.rows[0]

    const [coursesRes, cgpaRes, pendingRes, paymentsRes, feesRes] = await Promise.all([
      pool.query(
        `SELECT c.id, c.code, c.title, c.credit_units, c.is_compulsory
         FROM course_registrations cr
         JOIN courses c ON cr.course_id = c.id
         WHERE cr.student_id = $1 AND cr.session = $2 AND cr.semester = $3
         ORDER BY c.is_compulsory DESC, c.code ASC`,
        [studentId, session, semester]
      ),
      pool.query(
        `SELECT r.grade_point, c.credit_units
         FROM results r
         JOIN courses c ON r.course_id = c.id
         WHERE r.student_id = $1 AND r.status = 'approved'`,
        [studentId]
      ),
      pool.query(
        `SELECT
           SUM(CASE WHEN status IN ('pending', 'submitted') THEN 1 ELSE 0 END)::INTEGER AS pending_count,
           SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END)::INTEGER AS approved_count
         FROM results
         WHERE student_id = $1 AND session = $2 AND semester = $3`,
        [studentId, session, semester]
      ),
      pool.query(
        `SELECT fee_type, status
         FROM payments
         WHERE student_id = $1 AND session = $2 AND status = 'paid'`,
        [studentId, session]
      ),
      pool.query(
        `SELECT fee_type
         FROM fee_structures
         WHERE level = $1 AND session = $2
         AND (department = $3 OR department IS NULL)
         AND is_compulsory = true`,
        [level, session, department]
      )
    ])

    const registeredCourses = coursesRes.rows
    const totalUnits = registeredCourses.reduce((sum, c) => sum + Number(c.credit_units), 0)

    let totalPoints = 0
    let gradedUnits = 0
    for (const r of cgpaRes.rows) {
      totalPoints += parseFloat(r.grade_point) * parseInt(r.credit_units, 10)
      gradedUnits += parseInt(r.credit_units, 10)
    }
    const cgpa = gradedUnits > 0 ? parseFloat((totalPoints / gradedUnits).toFixed(2)) : 0

    const paidTypes = new Set(paymentsRes.rows.map(p => p.fee_type))
    const compulsoryFees = feesRes.rows
    const feesPaid =
      paidTypes.has('Combined School Fees') ||
      (compulsoryFees.length > 0 && compulsoryFees.every(f => paidTypes.has(f.fee_type)))

    res.json({
      session,
      semester,
      cgpa,
      classification: classifyCGPA(cgpa),
      stats: {
        registered_courses_count: registeredCourses.length,
        total_units: totalUnits,
        fees_paid: feesPaid,
        pending_results_count: pendingRes.rows[0]?.pending_count || 0,
        approved_results_count: pendingRes.rows[0]?.approved_count || 0
      },
      registered_courses: registeredCourses
    })
  } catch (error) {
    console.error('Student dashboard error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/dashboard/staff
const getStaffDashboard = async (req, res) => {
  try {
    const settings = await getActiveSettings()
    const { current_session: session, current_semester: semester } = settings

    const staffRes = await pool.query(
      'SELECT department, faculty FROM staff WHERE user_id = $1',
      [req.user.id]
    )

    if (staffRes.rows.length === 0) {
      return res.status(404).json({ message: 'Staff record not found' })
    }

    const { department } = staffRes.rows[0]

    const [coursesRes, totalStudentsRes, pendingRes] = await Promise.all([
      pool.query(
        `SELECT
           c.id,
           c.code,
           c.title,
           c.level,
           c.credit_units,
           COUNT(DISTINCT cr.student_id)::INTEGER AS student_count
         FROM courses c
         LEFT JOIN course_registrations cr
           ON cr.course_id = c.id AND cr.session = $2 AND cr.semester = $3
         WHERE c.department = $1
         GROUP BY c.id
         ORDER BY c.level ASC, c.code ASC`,
        [department, session, semester]
      ),
      pool.query(
        `SELECT COUNT(DISTINCT cr.student_id)::INTEGER AS total
         FROM course_registrations cr
         JOIN courses c ON cr.course_id = c.id
         WHERE c.department = $1 AND cr.session = $2 AND cr.semester = $3`,
        [department, session, semester]
      ),
      pool.query(
        `SELECT
           COUNT(DISTINCT CASE WHEN status = 'pending' THEN course_id END)::INTEGER AS pending_courses,
           COUNT(DISTINCT CASE WHEN status = 'submitted' THEN course_id END)::INTEGER AS submitted_courses
         FROM results
         WHERE submitted_by = $1 AND session = $2 AND semester = $3`,
        [req.user.id, session, semester]
      )
    ])

    res.json({
      session,
      semester,
      department,
      stats: {
        courses_count: coursesRes.rows.length,
        total_students: totalStudentsRes.rows[0]?.total || 0,
        pending_results_count: pendingRes.rows[0]?.pending_courses || 0,
        submitted_results_count: pendingRes.rows[0]?.submitted_courses || 0
      },
      courses: coursesRes.rows
    })
  } catch (error) {
    console.error('Staff dashboard error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/dashboard/admin
const getAdminDashboard = async (req, res) => {
  try {
    const settings = await getActiveSettings()

    const [
      countsRes,
      pendingApprovalsRes,
      pendingPaymentsRes,
      pendingSiwesRes,
      activityRes
    ] = await Promise.all([
      pool.query(
        `SELECT
           (SELECT COUNT(*)::INTEGER FROM students) AS total_students,
           (SELECT COUNT(*)::INTEGER FROM users WHERE role = 'student' AND is_active = true) AS active_students,
           (SELECT COUNT(*)::INTEGER FROM staff) AS total_staff,
           (SELECT COUNT(*)::INTEGER FROM departments) AS total_departments,
           (SELECT COUNT(*)::INTEGER FROM courses) AS total_courses`
      ),
      pool.query(
        `SELECT COUNT(DISTINCT (course_id, session, semester))::INTEGER AS count
         FROM results
         WHERE status = 'submitted'`
      ),
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM payments
         WHERE status = 'pending'`
      ),
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM siwes
         WHERE status = 'pending'`
      ),
      pool.query(
        `SELECT action, timestamp, type FROM (
           SELECT
             ('New student registered — ' || s.matric_no) AS action,
             u.created_at AS timestamp,
             'blue' AS type
           FROM students s
           JOIN users u ON s.user_id = u.id
           UNION ALL
           SELECT
             ('Fee payment confirmed — ' || st.matric_no) AS action,
             COALESCE(p.paid_at, p.created_at) AS timestamp,
             'green' AS type
           FROM payments p
           JOIN students st ON p.student_id = st.id
           WHERE p.status = 'paid'
           UNION ALL
           SELECT
             ('Result approved — ' || c.code || ' (' || r.session || ')') AS action,
             MAX(r.updated_at) AS timestamp,
             'green' AS type
           FROM results r
           JOIN courses c ON r.course_id = c.id
           WHERE r.status = 'approved'
           GROUP BY c.code, r.session, r.semester
           UNION ALL
           SELECT
             ('Result submitted — ' || c.code || ' (' || r.session || ')') AS action,
             MAX(r.updated_at) AS timestamp,
             'yellow' AS type
           FROM results r
           JOIN courses c ON r.course_id = c.id
           WHERE r.status = 'submitted'
           GROUP BY c.code, r.session, r.semester
         ) activities
         ORDER BY timestamp DESC
         LIMIT 8`
      )
    ])

    const counts = countsRes.rows[0]
    const pendingApprovals = pendingApprovalsRes.rows[0]?.count || 0
    const pendingPayments = pendingPaymentsRes.rows[0]?.count || 0
    const pendingSiwes = pendingSiwesRes.rows[0]?.count || 0

    const pendingActions = []
    if (pendingApprovals > 0) {
      pendingActions.push({
        action: `${pendingApprovals} course ${pendingApprovals === 1 ? 'result submission' : 'result submissions'} awaiting HOD approval`,
        urgent: true
      })
    }
    if (pendingPayments > 0) {
      pendingActions.push({
        action: `${pendingPayments} pending fee ${pendingPayments === 1 ? 'payment' : 'payments'} awaiting confirmation`,
        urgent: true
      })
    }
    if (pendingSiwes > 0) {
      pendingActions.push({
        action: `${pendingSiwes} SIWES ${pendingSiwes === 1 ? 'placement' : 'placements'} pending review`,
        urgent: false
      })
    }

    res.json({
      session: settings.current_session,
      semester: settings.current_semester,
      stats: {
        total_students: counts.total_students,
        active_students: counts.active_students,
        total_staff: counts.total_staff,
        total_departments: counts.total_departments,
        total_courses: counts.total_courses,
        pending_actions_count: pendingApprovals + pendingPayments + pendingSiwes
      },
      recent_activities: activityRes.rows,
      pending_actions: pendingActions
    })
  } catch (error) {
    console.error('Admin dashboard error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getStudentDashboard,
  getStaffDashboard,
  getAdminDashboard
}
