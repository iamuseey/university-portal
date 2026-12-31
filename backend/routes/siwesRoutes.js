const express = require('express')
const router = express.Router()
const { auth, requireRole } = require('../middleware/authMiddleware')
const {
  getSiwesDetails,
  submitWeeklyLog,
  updateSiwesDetails
} = require('../controllers/siwesController')

router.get('/details', auth, getSiwesDetails)
router.post('/log', auth, requireRole('student'), submitWeeklyLog)
router.post('/update', auth, requireRole('student'), updateSiwesDetails)

module.exports = router