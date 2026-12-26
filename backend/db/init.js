const fs = require('fs')
const path = require('path')
const pool = require('../config/db')

async function init() {
  const schemaPath = path.join(__dirname, 'schema.sql')
  const sql = fs.readFileSync(schemaPath, 'utf8')

  try {
    await pool.query(sql)
    console.log('Database schema initialized successfully!')
  } catch (err) {
    console.error('Schema initialization failed:', err)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

init()
