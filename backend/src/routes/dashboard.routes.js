import { Router } from 'express'
import { authenticate, requireRole } from '../auth.js'
import pool from '../db.js'

const router = Router()

async function count(sql, values = []) {
  const [rows] = await pool.execute(sql, values)
  return Number(rows[0].total)
}

async function activityFor(user, admin) {
  const scope = admin ? '' : 'WHERE user_id = ?'
  const values = admin ? [] : [user.id]
  const [rows] = await pool.execute(
    `SELECT id, type, title, status, created_at AS createdAt FROM (
       SELECT id, 'lost' AS type, title, status, created_at, user_id FROM lost_items
       UNION ALL
       SELECT id, 'found' AS type, title, status, created_at, user_id FROM found_items
       UNION ALL
       SELECT id, 'claim' AS type, title, status, created_at, user_id FROM claims
     ) AS activity ${scope} ORDER BY created_at DESC LIMIT 6`,
    values,
  )
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    detail: `${row.type[0].toUpperCase()}${row.type.slice(1)} item · ${row.status}`,
    createdAt: row.createdAt,
  }))
}

router.get('/student', authenticate, requireRole('student'), async (request, response, next) => {
  try {
    const userId = request.user.id
    const [lostItems, foundItems, matchedItems, pendingClaims, recentActivities] = await Promise.all([
      count('SELECT COUNT(*) AS total FROM lost_items WHERE user_id = ?', [userId]),
      count('SELECT COUNT(*) AS total FROM found_items WHERE user_id = ?', [userId]),
      count("SELECT COUNT(*) AS total FROM item_matches WHERE user_id = ? AND status IN ('suggested', 'confirmed')", [userId]),
      count("SELECT COUNT(*) AS total FROM claims WHERE user_id = ? AND status = 'pending'", [userId]),
      activityFor(request.user, false),
    ])
    return response.json({
      user: request.user,
      stats: { lostItems, foundItems, matchedItems, pendingClaims },
      recentActivities,
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/admin', authenticate, requireRole('admin'), async (request, response, next) => {
  try {
    const [totalUsers, totalLostItems, totalFoundItems, pendingRequests, recentActivities] = await Promise.all([
      count('SELECT COUNT(*) AS total FROM users'),
      count('SELECT COUNT(*) AS total FROM lost_items'),
      count('SELECT COUNT(*) AS total FROM found_items'),
      count("SELECT COUNT(*) AS total FROM claims WHERE status = 'pending'"),
      activityFor(request.user, true),
    ])
    return response.json({
      user: request.user,
      stats: { totalUsers, totalLostItems, totalFoundItems, pendingRequests },
      recentActivities,
    })
  } catch (error) {
    return next(error)
  }
})

export default router
