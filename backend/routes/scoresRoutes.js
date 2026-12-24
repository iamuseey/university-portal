const express = require('express')
const router = express.Router()
const { auth, requireRole, SCORING_ROLES, HOD_ROLES } = require('../middleware/authMiddleware')
const {
  getStudentsForCourse,
  saveScores,
  submitScores,
  approveScores
} = require('../controllers/scoresController')

router.get('/students', auth, requireRole(...SCORING_ROLES), getStudentsForCourse)
router.post('/save', auth, requireRole(...SCORING_ROLES), saveScores)
router.post('/submit', auth, requireRole(...SCORING_ROLES), submitScores)
router.post('/approve', auth, requireRole(...HOD_ROLES), approveScores)

module.exports = router