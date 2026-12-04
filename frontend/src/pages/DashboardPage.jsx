import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import api, { getApiError } from '../lib/api'

const studentNav = [
  { label: 'Dashboard', icon: '▦', href: '#overview', active: true },
  { label: 'Report lost item', icon: '⌕', href: '#lost' },
  { label: 'Report found item', icon: '＋', href: '#found' },
  { label: 'AI item matching', icon: '✳', href: '#matching' },
  { label: 'Search items', icon: '⌕', href: '#search' },
  { label: 'My reports', icon: '▤', href: '#reports' },
  { label: 'Notifications', icon: '♧', href: '#notifications', badge: true },
  { label: 'My profile', icon: '♙', href: '#profile' },
]
const adminNav = [
  { label: 'Dashboard', icon: '▦', href: '#overview', active: true },
  { label: 'Manage users', icon: '♙', href: '#users' },
  { label: 'Manage reports', icon: '▤', href: '#reports' },
  { label: 'View claims', icon: '◇', href: '#claims' },
]

const metricsConfig = {
  student: [
    { key: 'lostItems', label: 'Lost items', icon: '⌕', tone: 'lavender', caption: 'Reported by you' },
    { key: 'foundItems', label: 'Found items', icon: '✦', tone: 'mint', caption: 'Reported by you' },
    { key: 'matchedItems', label: 'Matched items', icon: '⟷', tone: 'peach', caption: 'Potential connections' },
    { key: 'pendingClaims', label: 'Pending claims', icon: '◷', tone: 'blue', caption: 'Awaiting a response' },
  ],
  admin: [
    { key: 'totalUsers', label: 'Total users', icon: '♙', tone: 'lavender', caption: 'Registered accounts' },
    { key: 'totalLostItems', label: 'Lost items', icon: '⌕', tone: 'mint', caption: 'Across your campus' },
    { key: 'totalFoundItems', label: 'Found items', icon: '✦', tone: 'peach', caption: 'Across your campus' },
    { key: 'pendingRequests', label: 'Pending requests', icon: '◷', tone: 'blue', caption: 'Claims to review' },
  ],
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'
}

function formatDate(value) {
  if (!value) return 'Recently'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}

export default function DashboardPage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user.role === 'admin'
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)
  const [notice, setNotice] = useState('')
  const [today] = useState(() => new Date())

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/dashboard/${isAdmin ? 'admin' : 'student'}`)
      setDashboard(data)
      setUser(data.user)
    } catch (requestError) {
      setError(getApiError(requestError))
      if (requestError.response?.status === 401) {
        setUser(null)
        navigate('/login', { replace: true })
      }
    } finally {
      setLoading(false)
    }
  }, [isAdmin, navigate, setUser])

  useEffect(() => {
    let active = true
    api.get(`/dashboard/${isAdmin ? 'admin' : 'student'}`)
      .then(({ data }) => {
        if (!active) return
        setDashboard(data)
        setUser(data.user)
      })
      .catch((requestError) => {
        if (!active) return
        setError(getApiError(requestError))
        if (requestError.response?.status === 401) {
          setUser(null)
          navigate('/login', { replace: true })
        }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [isAdmin, navigate, setUser])

  async function logout() {
    setLoggingOut(true)
    try {
      await api.post('/auth/logout')
      setUser(null)
      navigate('/login', { replace: true })
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        setUser(null)
        navigate('/login', { replace: true })
        return
      }
      setError(getApiError(requestError))
      setLoggingOut(false)
    }
  }

  const displayName = user.fullName || user.full_name || 'Campus member'
  const navItems = isAdmin ? adminNav : studentNav
  const title = isAdmin ? 'Admin dashboard' : 'Your dashboard'
  const greetingName = displayName.split(' ')[0]

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Link className="brand sidebar-brand" to="/"><span className="brand-mark">f</span><span>findly<span className="brand-dot">.</span></span></Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => <a key={item.label} href={item.href} className={`nav-link ${item.active ? 'nav-active' : ''}`} onClick={(event) => { if (item.href !== '#overview' && item.href !== '#profile') { event.preventDefault(); setNotice(`${item.label} will be available in a future Findly update.`) } }}>
            <span className="nav-icon">{item.icon}</span><span>{item.label}</span>{item.badge && <span className="nav-dot" />}
          </a>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help"><span className="help-spark">✳</span><strong>Need a hand?</strong><span>We’re always here to help.</span><a href="mailto:support@example.com">Contact support <span>→</span></a></div>
        <button className="nav-link logout-link" onClick={logout} disabled={loggingOut}><span className="nav-icon">↪</span>{loggingOut ? 'Signing out…' : 'Log out'}</button>
        <div className="sidebar-user"><span className="avatar">{initials(displayName)}</span><span className="sidebar-user-copy"><strong>{displayName}</strong><small>{isAdmin ? 'Administrator' : 'Student'}</small></span><span className="user-more">···</span></div>
      </aside>
      <main className="dashboard-main">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{title}</strong></div><div className="topbar-right"><button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice('Notifications will be available in a future Findly update.')}>♧<i /></button><span className="topbar-divider" /><div className="topbar-profile"><span className="avatar avatar-small">{initials(displayName)}</span><span>{displayName}</span><span className="chevron">⌄</span></div></div></header>
        <div className="dashboard-content">
          <div className="welcome-row">
            <div><span className="eyebrow">YOUR CAMPUS, A LITTLE CLOSER</span><h1>{isAdmin ? 'Good to see you, ' : 'Hey, '}{greetingName}<span className="wave">✦</span></h1><p>{isAdmin ? 'Here’s what’s happening across your campus today.' : 'Here’s your little corner of the lost & found.'}</p></div>
            <div className="date-chip"><span>◷</span>{new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(today)}</div>
          </div>
          {error && <div className="dashboard-alert" role="alert"><span>{error}</span><button onClick={loadDashboard}>Try again</button></div>}
          {notice && <div className="dashboard-notice" role="status"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
          <section className="metric-grid" aria-label="Dashboard overview">
            {metricsConfig[isAdmin ? 'admin' : 'student'].map((metric) => <article className="metric-card" key={metric.key}>
              <div className={`metric-icon metric-${metric.tone}`}>{metric.icon}</div><span className="metric-label">{metric.label}</span>
              <strong className="metric-value">{loading ? <span className="skeleton-number" /> : (dashboard?.stats?.[metric.key] ?? '—')}</strong>
              <span className="metric-caption">{metric.caption}</span>
            </article>)}
          </section>
          <div className="dashboard-lower">
            <section className="panel activity-panel">
              <div className="panel-heading"><div><h2>Recent activity</h2><p>{isAdmin ? 'The latest updates from your campus' : 'A little timeline of your activity'}</p></div><button className="subtle-button" onClick={loadDashboard} aria-label="Refresh activity">↻</button></div>
              {loading ? <div className="empty-activity"><span className="spinner" />Loading your activity…</div> : dashboard?.recentActivities?.length ? <ul className="activity-list">{dashboard.recentActivities.map((activity) => <li key={`${activity.type}-${activity.id}`}><span className={`activity-icon activity-${activity.type}`}>{activity.type === 'lost' ? '⌕' : activity.type === 'found' ? '✦' : '◇'}</span><div className="activity-copy"><strong>{activity.title}</strong><span>{activity.detail}</span></div><time>{formatDate(activity.createdAt)}</time></li>)}</ul> : <div className="empty-activity"><span className="empty-illustration">✳</span><strong>No activity just yet</strong><span>{isAdmin ? 'New reports and claims will show up here.' : 'When you report an item, you’ll see it here.'}</span></div>}
            </section>
            <section className="panel profile-panel" id="profile">
              <div className="panel-heading"><div><h2>Your profile</h2><p>Your account information</p></div><span className="profile-status"><i /> Active</span></div>
              <div className="profile-summary"><span className="avatar avatar-large">{initials(displayName)}</span><div><strong>{displayName}</strong><span>{isAdmin ? 'Campus administrator' : 'Student account'}</span></div></div>
              <div className="profile-details"><div><span>Email address</span><strong>{user.email}</strong></div><div><span>Phone number</span><strong>{user.phone || 'Not added'}</strong></div><div><span>Member since</span><strong>{formatDate(user.createdAt || user.created_at)}</strong></div></div>
              <a className="profile-button" href="#profile">Profile details <span>→</span></a>
            </section>
          </div>
          <div className="dashboard-footnote"><span>✦</span> Findly brings your campus community a little closer.</div>
        </div>
      </main>
    </div>
  )
}
