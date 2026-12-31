const express = require('express')
const router = express.Router()
const { auth, requireRole } = require('../middleware/authMiddleware')
const {
  getAvailableCourses,
  getRegisteredCourses,
  addCourse,
  removeCourse,
  submitRegistration
} = require('../controllers/courseController')

router.get('/available', auth, getAvailableCourses)
router.get('/registered', auth, getRegisteredCourses)
router.post('/add', auth, requireRole('student'), addCourse)
router.post('/remove', auth, requireRole('student'), removeCourse)
router.post('/submit', auth, requireRole('student'), submitRegistration)

module.exports = router