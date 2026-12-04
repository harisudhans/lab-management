import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/useAuth'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <main className="page-loading"><span className="spinner" />Checking your session…</main>
  }
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />
  }
  return children
}

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <main className="page-loading"><span className="spinner" />Loading your workspace…</main>
  return <Navigate to={user ? (user.role === 'admin' ? '/admin' : '/student') : '/login'} replace />
}

function App() {
  const { refreshUser } = useAuth()
  const navigate = useNavigate()

  async function handleAuthenticated() {
    const user = await refreshUser()
    navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true })
  }

  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage onAuthenticated={handleAuthenticated} />} />
      <Route path="/register" element={<RegisterPage onAuthenticated={handleAuthenticated} />} />
      <Route path="/student/*" element={<ProtectedRoute role="student"><DashboardPage /></ProtectedRoute>} />
      <Route path="/admin/*" element={<ProtectedRoute role="admin"><DashboardPage /></ProtectedRoute>} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}

export default App
