const crypto = require('crypto')
const pool = require('../config/db')
const { resolveStudentId, PAYMENT_APPROVER_ROLES } = require('../middleware/authMiddleware')

// Generate simulated Remita RRR number
const generateRRR = () => {
  const timestamp = Date.now().toString()
  const random = crypto.randomInt(0, 10000).toString().padStart(4, '0')
  return `RRR${timestamp}${random}`
}

// Get fee structure for student
const getFeeStructure = async (req, res) => {
  try {
    const { level, department, session } = req.query

    if (!level || !session) {
      return res.status(400).json({ message: 'level and session are required' })
    }

    const fees = await pool.query(
      `SELECT * FROM fee_structures 
       WHERE level = $1 
       AND session = $2
       AND (department = $3 OR department IS NULL)
       ORDER BY is_compulsory DESC, fee_type ASC`,
      [level, session, department || null]
    )

    const total = fees.rows.reduce((sum, fee) => sum + parseFloat(fee.amount), 0)

    res.json({
      fees: fees.rows,
      total_amount: total
    })

  } catch (error) {
    console.error('Get fees error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Get student payment status
const getPaymentStatus = async (req, res) => {
  try {
    const { student_id, session } = req.query
    const resolved = await resolveStudentId(req, student_id)
    if (resolved.error) {
      return res.status(resolved.status).json({ message: resolved.error })
    }

    const payments = await pool.query(
      `SELECT * FROM payments 
       WHERE student_id = $1 AND session = $2
       ORDER BY created_at DESC`,
      [resolved.studentId, session]
    )

    const totalPaid = payments.rows
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + parseFloat(p.amount), 0)

    res.json({
      payments: payments.rows,
      total_paid: totalPaid
    })

  } catch (error) {
    console.error('Get payment status error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Generate RRR for payment (amount derived server-side from fee_structures)
const generatePayment = async (req, res) => {
  try {
    const { student_id, session, fee_type } = req.body
    const resolved = await resolveStudentId(req, student_id)
    if (resolved.error) {
      return res.status(resolved.status).json({ message: resolved.error })
    }

    if (!session || !fee_type) {
      return res.status(400).json({ message: 'session and fee_type are required' })
    }

    const studentId = resolved.studentId

    // Check if already paid
    const existing = await pool.query(
      `SELECT * FROM payments 
       WHERE student_id = $1 AND session = $2 
       AND fee_type = $3 AND status = 'paid'`,
      [studentId, session, fee_type]
    )

    if (existing.rows.length > 0) {
      return res.status(400).json({ message: `${fee_type} already paid!` })
    }

    // Check if RRR already generated
    const pending = await pool.query(
      `SELECT * FROM payments 
       WHERE student_id = $1 AND session = $2 
       AND fee_type = $3 AND status = 'pending'`,
      [studentId, session, fee_type]
    )

    if (pending.rows.length > 0) {
      return res.json({
        message: 'RRR already generated',
        payment: pending.rows[0]
      })
    }

    // Look up student's authoritative level and department
    const studentInfo = await pool.query(
      `SELECT s.level, d.department_name AS department
       FROM students s
       JOIN departments d ON s.department_id = d.id
       WHERE s.id = $1`,
      [studentId]
    )

    if (studentInfo.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' })
    }

    const { level, department } = studentInfo.rows[0]

    // Calculate authoritative fee amount from fee_structures
    let amount = 0
    if (fee_type === 'Combined School Fees') {
      const fees = await pool.query(
        `SELECT amount FROM fee_structures
         WHERE level = $1 AND session = $2
         AND (department = $3 OR department IS NULL)`,
        [level, session, department]
      )
      amount = fees.rows.reduce((sum, fee) => sum + parseFloat(fee.amount), 0)
    } else {
      const feeResult = await pool.query(
        `SELECT amount FROM fee_structures
         WHERE level = $1 AND session = $2
         AND fee_type = $3
         AND (department = $4 OR department IS NULL)
         LIMIT 1`,
        [level, session, fee_type, department]
      )
      if (feeResult.rows.length === 0) {
        return res.status(404).json({ message: 'Fee item not found for this student' })
      }
      amount = parseFloat(feeResult.rows[0].amount)
    }

    if (amount <= 0) {
      return res.status(400).json({ message: 'No fee structure configured for this session' })
    }

    // Generate new RRR
    const rrr = generateRRR()

    const payment = await pool.query(
      `INSERT INTO payments (student_id, session, fee_type, amount, remita_rrr, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [studentId, session, fee_type, amount, rrr]
    )

    res.json({
      message: 'RRR generated successfully',
      payment: payment.rows[0]
    })

  } catch (error) {
    console.error('Generate payment error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

// Confirm payment (bursar/admin in all envs; student self-confirm allowed only in local/dev simulation)
const confirmPayment = async (req, res) => {
  try {
    const { payment_id, remita_rrr } = req.body

    if (!payment_id || !remita_rrr) {
      return res.status(400).json({ message: 'payment_id and remita_rrr are required' })
    }

    const isApprover = PAYMENT_APPROVER_ROLES.includes(req.user.role)

    if (!isApprover && process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        message: 'Self-confirmation is disabled in production. Payments must be verified by Bursar or Remita.'
      })
    }

    let params = [payment_id, remita_rrr]
    let ownershipClause = ''

    if (!isApprover) {
      const resolved = await resolveStudentId(req)
      if (resolved.error) {
        return res.status(resolved.status).json({ message: resolved.error })
      }
      params.push(resolved.studentId)
      ownershipClause = ` AND student_id = $${params.length}`
    }

    const payment = await pool.query(
      `UPDATE payments 
       SET status = 'paid', paid_at = NOW(), payment_method = 'Remita'
       WHERE id = $1 AND remita_rrr = $2 AND status = 'pending'${ownershipClause}
       RETURNING *`,
      params
    )

    if (payment.rows.length === 0) {
      return res.status(404).json({ message: 'Pending payment not found' })
    }

    res.json({
      message: 'Payment confirmed successfully!',
      payment: payment.rows[0]
    })

  } catch (error) {
    console.error('Confirm payment error:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  getFeeStructure,
  getPaymentStatus,
  generatePayment,
  confirmPayment
}