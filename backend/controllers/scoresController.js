const pool = require('../config/db')

const calculateGrade = (total) => {
  if (total >= 70) return { grade: 'A', point: 5.0 }
  if (total >= 60) return { grade: 'B', point: 4.0 }
  if (total >= 50) return { grade: 'C', point: 3.0 }
  if (total >= 45) return { grade: 'D', point: 2.0 }
  return { grade: 'F', point: 0.0 }
}

/**
 * For HOD users, returns their department name so approval/review actions
 * are scoped to their own department. Dean/admin return null (unrestricted).
 */
const getHodDepartmentScope = async (user) => {
  if (user.role !== 'hod') return null
  const result = await pool.query(
    'SELECT department FROM staff WHERE user_id = $1',
    [user.id]
  )
  return result.rows[0]?.department || null
}

// Get students registered for a course
const getStudentsForCourse = async (req, res) => {
  try {
    const { course_id, session, semester } = req.query

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const students = await pool.query(
      `SELECT 
        cr.student_id,
        u.full_name,
        s.matric_no,
        r.ca_score,
        r.exam_score,
        r.total_score,
        r.grade,
        r.status as result_status
       FROM course_registrations cr
       JOIN students s ON cr.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN results r ON r.student_id = cr.student_id 
         AND r.course_id = cr.course_id 
         AND r.session = cr.session
         AND r.semester = cr.semester
       WHERE cr.course_id = $1 
       AND cr.session = $2 
       AND cr.semester = $3
       ORDER BY s.matric_no ASC`,
      [course_id, session, semester]
    )

    res.json({ students: students.rows })

  } catch (error) {
    console.error('Get students error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Save scores (server computes total, grade, and grade_point; submitted_by from JWT)
const saveScores = async (req, res) => {
  const { scores } = req.body

  if (!Array.isArray(scores) || scores.length === 0) {
    return res.status(400).json({ message: 'scores array is required' })
  }

  const submittedBy = req.user.id
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    for (const score of scores) {
      const ca = Number(score.ca_score)
      const exam = Number(score.exam_score)

      if (!score.student_id || !score.course_id || !score.session || !score.semester) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Each score requires student_id, course_id, session, and semester' })
      }

      if (Number.isNaN(ca) || ca < 0 || ca > 30 || Number.isNaN(exam) || exam < 0 || exam > 70) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Scores must be valid numbers (CA: 0-30, Exam: 0-70)' })
      }

      const total = ca + exam
      const { grade, point } = calculateGrade(total)

      await client.query(
        `INSERT INTO results 
          (student_id, course_id, session, semester, ca_score, exam_score, total_score, grade, grade_point, submitted_by, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
         ON CONFLICT (student_id, course_id, session, semester) 
         DO UPDATE SET 
           ca_score = $5,
           exam_score = $6,
           total_score = $7,
           grade = $8,
           grade_point = $9,
           submitted_by = $10,
           status = 'pending',
           updated_at = NOW()
         WHERE results.status <> 'approved'`,
        [
          score.student_id,
          score.course_id,
          score.session,
          score.semester,
          ca,
          exam,
          total,
          grade,
          point,
          submittedBy
        ]
      )
    }

    await client.query('COMMIT')
    res.json({ message: 'Scores saved successfully' })

  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Save scores error:', error)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
}

// Submit scores to HOD
const submitScores = async (req, res) => {
  try {
    const { course_id, session, semester } = req.body

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const submittedBy = req.user.id

    const result = await pool.query(
      `UPDATE results 
       SET status = 'submitted', updated_at = NOW()
       WHERE course_id = $1 
       AND session = $2 
       AND semester = $3
       AND submitted_by = $4
       AND status = 'pending'`,
      [course_id, session, semester, submittedBy]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'No pending scores found to submit for this course' })
    }

    res.json({
      message: 'Results submitted to HOD successfully',
      updated_count: result.rowCount
    })

  } catch (error) {
    console.error('Submit scores error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// List grouped course submissions for HOD review
const getSubmissions = async (req, res) => {
  try {
    const { session, semester, status } = req.query
    const hodDept = await getHodDepartmentScope(req.user)

    if (req.user.role === 'hod' && !hodDept) {
      return res.status(403).json({ message: 'HOD department profile not found' })
    }

    const params = []
    let where = 'WHERE 1=1'

    if (hodDept) {
      params.push(hodDept)
      where += ` AND c.department = $${params.length}`
    }

    if (session) {
      params.push(session)
      where += ` AND r.session = $${params.length}`
    }

    if (semester) {
      params.push(Number(semester))
      where += ` AND r.semester = $${params.length}`
    }

    if (status && status !== 'all') {
      params.push(status)
      where += ` AND r.status = $${params.length}`
    }

    const submissions = await pool.query(
      `SELECT
        r.course_id,
        c.code,
        c.title,
        c.credit_units,
        c.level,
        c.department,
        r.session,
        r.semester,
        r.status,
        COALESCE(u.full_name, 'Unknown Lecturer') AS lecturer_name,
        COUNT(*)::INTEGER AS student_count,
        ROUND(AVG(r.total_score), 1) AS average_score,
        MAX(r.updated_at) AS last_updated
       FROM results r
       JOIN courses c ON r.course_id = c.id
       LEFT JOIN users u ON r.submitted_by = u.id
       ${where}
       GROUP BY r.course_id, c.code, c.title, c.credit_units, c.level, c.department,
                r.session, r.semester, r.status, u.full_name
       ORDER BY
         CASE r.status
           WHEN 'submitted' THEN 1
           WHEN 'pending' THEN 2
           WHEN 'approved' THEN 3
           ELSE 4
         END,
         r.session DESC,
         c.code ASC`,
      params
    )

    // Summary counts for the HOD's scope (ignoring status filter)
    const countParams = []
    let countWhere = 'WHERE 1=1'
    if (hodDept) {
      countParams.push(hodDept)
      countWhere += ` AND c.department = $${countParams.length}`
    }
    if (session) {
      countParams.push(session)
      countWhere += ` AND r.session = $${countParams.length}`
    }
    if (semester) {
      countParams.push(Number(semester))
      countWhere += ` AND r.semester = $${countParams.length}`
    }

    const countsRes = await pool.query(
      `SELECT status, COUNT(DISTINCT (r.course_id, r.session, r.semester))::INTEGER AS count
       FROM results r
       JOIN courses c ON r.course_id = c.id
       ${countWhere}
       GROUP BY status`,
      countParams
    )

    const counts = { pending: 0, submitted: 0, approved: 0 }
    for (const row of countsRes.rows) {
      if (row.status in counts) {
        counts[row.status] = row.count
      }
    }

    res.json({
      submissions: submissions.rows,
      counts
    })
  } catch (error) {
    console.error('Get submissions error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Get individual student score rows for one course submission
const getSubmissionDetails = async (req, res) => {
  try {
    const { course_id, session, semester } = req.query

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const hodDept = await getHodDepartmentScope(req.user)
    const courseRes = await pool.query(
      'SELECT id, code, title, credit_units, level, department FROM courses WHERE id = $1',
      [course_id]
    )

    if (courseRes.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' })
    }

    const course = courseRes.rows[0]
    if (hodDept && course.department !== hodDept) {
      return res.status(403).json({ message: 'Forbidden: course belongs to another department' })
    }

    const rows = await pool.query(
      `SELECT
        r.id,
        r.student_id,
        s.matric_no,
        u.full_name,
        r.ca_score,
        r.exam_score,
        r.total_score,
        r.grade,
        r.grade_point,
        r.status,
        r.updated_at
       FROM results r
       JOIN students s ON r.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE r.course_id = $1
       AND r.session = $2
       AND r.semester = $3
       ORDER BY s.matric_no ASC`,
      [course_id, session, Number(semester)]
    )

    res.json({
      course,
      results: rows.rows
    })
  } catch (error) {
    console.error('Get submission details error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// HOD approve scores
const approveScores = async (req, res) => {
  try {
    const { course_id, session, semester } = req.body

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const hodDept = await getHodDepartmentScope(req.user)
    if (hodDept) {
      const courseRes = await pool.query('SELECT department FROM courses WHERE id = $1', [course_id])
      if (courseRes.rows.length === 0) {
        return res.status(404).json({ message: 'Course not found' })
      }
      if (courseRes.rows[0].department !== hodDept) {
        return res.status(403).json({ message: 'Forbidden: course belongs to another department' })
      }
    }

    const approvedBy = req.user.id

    const result = await pool.query(
      `UPDATE results 
       SET status = 'approved', approved_by = $4, updated_at = NOW()
       WHERE course_id = $1 
       AND session = $2 
       AND semester = $3
       AND status = 'submitted'`,
      [course_id, session, Number(semester), approvedBy]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'No submitted results found to approve for this course' })
    }

    res.json({
      message: 'Results approved and published successfully',
      updated_count: result.rowCount
    })

  } catch (error) {
    console.error('Approve scores error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// HOD return submitted scores back to lecturer for revision
const rejectScores = async (req, res) => {
  try {
    const { course_id, session, semester } = req.body

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const hodDept = await getHodDepartmentScope(req.user)
    if (hodDept) {
      const courseRes = await pool.query('SELECT department FROM courses WHERE id = $1', [course_id])
      if (courseRes.rows.length === 0) {
        return res.status(404).json({ message: 'Course not found' })
      }
      if (courseRes.rows[0].department !== hodDept) {
        return res.status(403).json({ message: 'Forbidden: course belongs to another department' })
      }
    }

    const result = await pool.query(
      `UPDATE results 
       SET status = 'pending', approved_by = NULL, updated_at = NOW()
       WHERE course_id = $1 
       AND session = $2 
       AND semester = $3
       AND status = 'submitted'`,
      [course_id, session, Number(semester)]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'No submitted results found to return for this course' })
    }

    res.json({
      message: 'Results returned to lecturer for revision',
      updated_count: result.rowCount
    })

  } catch (error) {
    console.error('Reject scores error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Lecturer: list grouped result submissions entered by the current user
const getMySubmissions = async (req, res) => {
  try {
    const { session, semester } = req.query
    const params = [req.user.id]
    let where = 'WHERE r.submitted_by = $1'

    if (session) {
      params.push(session)
      where += ` AND r.session = $${params.length}`
    }
    if (semester) {
      params.push(Number(semester))
      where += ` AND r.semester = $${params.length}`
    }

    const result = await pool.query(
      `SELECT
        r.course_id,
        c.code,
        c.title,
        c.credit_units,
        c.level,
        c.department,
        r.session,
        r.semester,
        r.status,
        COUNT(*)::INTEGER AS student_count,
        ROUND(AVG(r.total_score), 1) AS average_score,
        MAX(r.updated_at) AS last_updated
       FROM results r
       JOIN courses c ON r.course_id = c.id
       ${where}
       GROUP BY r.course_id, c.code, c.title, c.credit_units, c.level, c.department,
                r.session, r.semester, r.status
       ORDER BY
         CASE r.status
           WHEN 'pending' THEN 1
           WHEN 'submitted' THEN 2
           WHEN 'approved' THEN 3
           ELSE 4
         END,
         r.session DESC,
         c.code ASC`,
      params
    )

    res.json({ submissions: result.rows })
  } catch (error) {
    console.error('Get my submissions error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getStudentsForCourse,
  saveScores,
  submitScores,
  getMySubmissions,
  getSubmissions,
  getSubmissionDetails,
  approveScores,
  rejectScores
}