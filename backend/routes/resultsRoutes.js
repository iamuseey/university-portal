const express = require('express')
const router = express.Router()
const { auth } = require('../middleware/authMiddleware')
const {
  getStudentResults,
  getStudentSessions,
  getCGPA
} = require('../controllers/resultsController')

router.get('/student', auth, getStudentResults)
router.get('/sessions', auth, getStudentSessions)
router.get('/cgpa', auth, getCGPA)

module.exports = router