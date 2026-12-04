import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import pool from './db.js'
import authRoutes from './routes/auth.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'

const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET']
const missingConfiguration = () => required.filter((name) => !process.env[name])
const hasValidJwtSecret = () => (process.env.JWT_SECRET || '').length >= 32

const app = express()
const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('This origin is not allowed by the CORS policy.'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '20kb' }))
app.use(cookieParser())
app.get('/api/health', (_request, response) => {
  const missing = missingConfiguration()
  const configured = missing.length === 0 && hasValidJwtSecret()
  return response.status(configured ? 200 : 503).json({
    status: configured ? 'ok' : 'setup_required',
    databaseConfigured: configured,
    message: configured ? 'Findly API is ready.' : 'API is running. Configure backend/.env to enable login and registration.',
  })
})
app.use('/api', (_request, response, next) => {
  const missing = missingConfiguration()
  if (missing.length || !hasValidJwtSecret()) {
    return response.status(503).json({
      message: 'Backend setup is incomplete. Configure DB_HOST, DB_USER, DB_NAME, DB_PASSWORD, and a JWT_SECRET of at least 32 characters in backend/.env.',
    })
  }
  return next()
})
app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use((error, _request, response, _next) => {
  console.error(error)
  if (response.headersSent) return
  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: 'Request body must contain valid JSON.' })
  }
  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'Request body is too large.' })
  }
  if (error.message === 'This origin is not allowed by the CORS policy.') {
    return response.status(403).json({ message: 'This origin is not allowed.' })
  }
  return response.status(500).json({ message: 'An unexpected server error occurred.' })
})

const port = Number(process.env.PORT || 4000)
app.listen(port, () => {
  console.log(`Findly API listening on http://localhost:${port}`)
  const missing = missingConfiguration()
  if (missing.length || !hasValidJwtSecret()) {
    console.warn('Database/auth configuration is incomplete. See backend/.env.example; /api/health reports setup status.')
  } else {
    pool.query('SELECT 1').catch((error) => {
      console.error('MySQL connection failed; API is running but database features are unavailable:', error.message)
    })
  }
})
