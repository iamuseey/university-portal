const express = require('express')
const cors = require('cors')
require('dotenv').config()
const db = require('./config/db')

const authRoutes = require('./routes/authRoutes')
const courseRoutes = require('./routes/courseRoutes')
const paymentRoutes = require('./routes/paymentRoutes')
const resultsRoutes = require('./routes/resultsRoutes')
const scoresRoutes = require('./routes/scoresRoutes')
const siwesRoutes = require('./routes/siwesRoutes')
const academicRoutes = require('./routes/academicRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const adminRoutes = require('./routes/adminRoutes')
const hodRoutes = require('./routes/hodRoutes')

const app = express()

// Middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : null

if (!allowedOrigins) {
  console.warn('ALLOWED_ORIGINS not set; allowing localhost and *.vercel.app origins')
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true)
    if (allowedOrigins) {
      return allowedOrigins.includes(origin)
        ? callback(null, true)
        : callback(new Error('Not allowed by CORS'))
    }
    if (
      /^http:\/\/localhost(:\d+)?$/.test(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true)
    }
    return callback(new Error('Not allowed by CORS'))
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))
app.use(express.json())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/results', resultsRoutes)
app.use('/api/scores', scoresRoutes)
app.use('/api/siwes', siwesRoutes)
app.use('/api/academic', academicRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/hod', hodRoutes)

// Health check
app.get('/', (req, res) => {
  res.json({
    message: 'University Portal API is running!',
    version: '1.0.0',
    status: 'healthy'
  })
})

// Start server
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})