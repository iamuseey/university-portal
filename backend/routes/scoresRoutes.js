const express = require('express')
const router = express.Router()
const { auth, requireRole, SCORING_ROLES, HOD_ROLES } = require('../middleware/authMiddleware')
const {
  getStudentsForCourse,
  saveScores,
  submitScores,
  getMySubmissions,
  getSubmissions,
  getSubmissionDetails,
  approveScores,
  rejectScores
} = require('../controllers/scoresController')

router.get('/students', auth, requireRole(...SCORING_ROLES), getStudentsForCourse)
router.get('/my-submissions', auth, requireRole(...SCORING_ROLES), getMySubmissions)
router.post('/save', auth, requireRole(...SCORING_ROLES), saveScores)
router.post('/submit', auth, requireRole(...SCORING_ROLES), submitScores)

// HOD / Dean / Admin review and approval routes
router.get('/submissions', auth, requireRole(...HOD_ROLES), getSubmissions)
router.get('/submission-details', auth, requireRole(...HOD_ROLES), getSubmissionDetails)
router.post('/approve', auth, requireRole(...HOD_ROLES), approveScores)
router.post('/reject', auth, requireRole(...HOD_ROLES), rejectScores)

module.exports = router