import { timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import pool from '../db.js'
import { authenticate, COOKIE_NAME, cookieOptions, createSession, REMEMBER_SESSION_SECONDS, SHORT_SESSION_SECONDS } from '../auth.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
})

function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function publicUser(row) {
  return {
    id: row.id,
    fullName: row.fullName ?? row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    createdAt: row.createdAt ?? row.created_at,
  }
}

function registrationFields(body) {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const role = body.role
  if (fullName.length < 2 || fullName.length > 100) return { error: 'Full name must be between 2 and 100 characters.' }
  if (!validEmail(email)) return { error: 'Enter a valid email address.' }
  if (!/^\+?[\d\s().-]{7,24}$/.test(phone)) return { error: 'Enter a valid phone number.' }
  if (Buffer.byteLength(password, 'utf8') > 72) return { error: 'Password must be 72 bytes or fewer.' }
  if (password.length < 8) return { error: 'Password must be at least 8 characters long.' }
  if (!['student', 'admin'].includes(role)) return { error: 'Choose a valid account type.' }
  if (body.confirmPassword !== undefined && body.confirmPassword !== password) return { error: 'Your passwords do not match.' }
  return { fullName, email, phone: phone || null, password, role }
}

function constantTimeMatches(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) return false
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expected)
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer)
}

router.post('/register', authLimiter, async (request, response, next) => {
  const values = registrationFields(request.body || {})
  if (values.error) return response.status(400).json({ message: values.error })
  if (values.role === 'admin' && !constantTimeMatches(request.body.adminRegistrationKey, process.env.ADMIN_REGISTRATION_KEY)) {
    return response.status(403).json({ message: 'Administrator registration requires a valid invitation key.' })
  }

  try {
    const passwordHash = await bcrypt.hash(values.password, 12)
    const [result] = await pool.execute(
      'INSERT INTO users (full_name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      [values.fullName, values.email, values.phone, passwordHash, values.role],
    )
    const [rows] = await pool.execute(
      'SELECT id, full_name AS fullName, email, phone, role, created_at AS createdAt FROM users WHERE id = ?',
      [result.insertId],
    )
    await createSession(result.insertId, false, response)
    return response.status(201).json({ user: publicUser(rows[0]), message: 'Account created successfully.' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ message: 'An account with this email already exists.' })
    return next(error)
  }
})

router.post('/login', authLimiter, async (request, response, next) => {
  const body = request.body || {}
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!validEmail(email) || password.length === 0 || Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ message: 'Enter a valid email address and password.' })
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, full_name AS fullName, email, phone, password, role, created_at AS createdAt FROM users WHERE email = ? LIMIT 1',
      [email],
    )
    const matched = rows.length > 0 && await bcrypt.compare(password, rows[0].password)
    if (!matched) return response.status(401).json({ message: 'The email or password you entered is incorrect.' })

    const rememberMe = body.rememberMe === true
    await createSession(rows[0].id, rememberMe, response)
    return response.json({ user: publicUser(rows[0]), message: 'Signed in successfully.' })
  } catch (error) {
    return next(error)
  }
})

router.post('/logout', authenticate, async (request, response, next) => {
  try {
    await pool.execute('DELETE FROM auth_sessions WHERE token_id = ?', [request.tokenId])
    response.clearCookie(COOKIE_NAME, cookieOptions(0))
    return response.json({ message: 'Signed out successfully.' })
  } catch (error) {
    return next(error)
  }
})

router.get('/profile', authenticate, (request, response) => {
  return response.json({ user: publicUser(request.user) })
})

export default router
