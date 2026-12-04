import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import pool from './db.js'

export const COOKIE_NAME = 'findly_session'
export const SHORT_SESSION_SECONDS = 8 * 60 * 60
export const REMEMBER_SESSION_SECONDS = 7 * 24 * 60 * 60

export function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAge * 1000,
  }
}

export async function createSession(userId, rememberMe, response) {
  const lifetime = rememberMe ? REMEMBER_SESSION_SECONDS : SHORT_SESSION_SECONDS
  const tokenId = randomUUID()
  const expiresAt = new Date(Date.now() + lifetime * 1000)
  const token = jwt.sign({ sub: String(userId), jti: tokenId }, process.env.JWT_SECRET, { expiresIn: lifetime })
  await pool.execute('DELETE FROM auth_sessions WHERE expires_at <= CURRENT_TIMESTAMP')
  await pool.execute(
    'INSERT INTO auth_sessions (id, user_id, token_id, expires_at) VALUES (?, ?, ?, ?)',
    [randomUUID(), userId, tokenId, expiresAt],
  )
  response.cookie(COOKIE_NAME, token, cookieOptions(lifetime))
}

export async function authenticate(request, response, next) {
  const token = request.cookies[COOKIE_NAME]
  if (!token) return response.status(401).json({ message: 'Please sign in to continue.' })

  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET)
    if (typeof claims === 'string' || !claims.sub || !claims.jti) {
      return response.status(401).json({ message: 'Your session is invalid. Please sign in again.' })
    }

    const [rows] = await pool.execute(
      `SELECT u.id, u.full_name AS fullName, u.email, u.phone, u.role, u.created_at AS createdAt
       FROM auth_sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_id = ? AND s.user_id = ? AND s.expires_at > CURRENT_TIMESTAMP
       LIMIT 1`,
      [claims.jti, claims.sub],
    )
    if (!rows.length) return response.status(401).json({ message: 'Your session has expired. Please sign in again.' })
    request.user = rows[0]
    request.tokenId = claims.jti
    return next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return response.status(401).json({ message: 'Your session has expired. Please sign in again.' })
    }
    return next(error)
  }
}

export function requireRole(role) {
  return (request, response, next) => {
    if (request.user?.role !== role) {
      return response.status(403).json({ message: 'You do not have permission to access this resource.' })
    }
    return next()
  }
}
