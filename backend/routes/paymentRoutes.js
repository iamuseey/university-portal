const express = require('express')
const router = express.Router()
const { auth, requireRole, PAYMENT_APPROVER_ROLES } = require('../middleware/authMiddleware')
const {
  getFeeStructure,
  getPaymentStatus,
  generatePayment,
  confirmPayment
} = require('../controllers/paymentController')

router.get('/fees', auth, getFeeStructure)
router.get('/status', auth, getPaymentStatus)
router.post('/generate', auth, requireRole('student'), generatePayment)
router.post('/confirm', auth, requireRole('student', ...PAYMENT_APPROVER_ROLES), confirmPayment)

module.exports = router