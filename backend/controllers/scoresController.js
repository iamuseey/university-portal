const pool = require('../config/db')

const calculateGrade = (total) => {
  if (total >= 70) return { grade: 'A', point: 5.0 }
  if (total >= 60) return { grade: 'B', point: 4.0 }
  if (total >= 50) return { grade: 'C', point: 3.0 }
  if (total >= 45) return { grade: 'D', point: 2.0 }
  return { grade: 'F', point: 0.0 }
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
           status = 'pending'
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
       SET status = 'submitted'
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

// HOD approve scores
const approveScores = async (req, res) => {
  try {
    const { course_id, session, semester } = req.body

    if (!course_id || !session || !semester) {
      return res.status(400).json({ message: 'course_id, session, and semester are required' })
    }

    const approvedBy = req.user.id

    const result = await pool.query(
      `UPDATE results 
       SET status = 'approved', approved_by = $4
       WHERE course_id = $1 
       AND session = $2 
       AND semester = $3
       AND status = 'submitted'`,
      [course_id, session, semester, approvedBy]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'No submitted results found to approve for this course' })
    }

    res.json({
      message: 'Results approved successfully',
      updated_count: result.rowCount
    })

  } catch (error) {
    console.error('Approve scores error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getStudentsForCourse,
  saveScores,
  submitScores,
  approveScores
}