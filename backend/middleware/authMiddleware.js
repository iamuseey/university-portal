const jwt = require('jsonwebtoken')
const pool = require('../config/db')

const STAFF_ROLES = ['staff', 'lecturer', 'hod', 'dean', 'bursar', 'admin']
const SCORING_ROLES = ['staff', 'lecturer', 'hod', 'dean', 'admin']
const HOD_ROLES = ['hod', 'dean', 'admin']
const PAYMENT_APPROVER_ROLES = ['bursar', 'admin']

const auth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || ''
    const [scheme, token] = authHeader.split(' ')

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Access denied' })
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET environment variable is not configured')
      return res.status(500).json({ message: 'Server configuration error' })
    }

    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Access denied' })
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: insufficient permissions' })
  }

  next()
}

/**
 * Resolves the target student.id for a request.
 * Students may only access their own record (derived from JWT, with DB fallback
 * for tokens issued before student_id was embedded). Staff/HOD/admin callers
 * may pass an explicit requestedStudentId.
 */
const resolveStudentId = async (req, requestedStudentId) => {
  if (req.user.role === 'student') {
    let ownStudentId = req.user.student_id
    if (!ownStudentId) {
      const result = await pool.query(
        'SELECT id FROM students WHERE user_id = $1',
        [req.user.id]
      )
      if (result.rows.length === 0) {
        return { error: 'Student record not found', status: 404 }
      }
      ownStudentId = result.rows[0].id
    }

    if (
      requestedStudentId !== undefined &&
      requestedStudentId !== null &&
      requestedStudentId !== '' &&
      Number(requestedStudentId) !== Number(ownStudentId)
    ) {
      return { error: 'Forbidden: cannot access another student record', status: 403 }
    }

    return { studentId: Number(ownStudentId) }
  }

  if (!requestedStudentId) {
    return { error: 'student_id is required', status: 400 }
  }

  const parsed = Number(requestedStudentId)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { error: 'Invalid student_id', status: 400 }
  }

  return { studentId: parsed }
}

module.exports = {
  auth,
  requireRole,
  resolveStudentId,
  STAFF_ROLES,
  SCORING_ROLES,
  HOD_ROLES,
  PAYMENT_APPROVER_ROLES
}