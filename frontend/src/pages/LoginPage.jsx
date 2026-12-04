import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import api, { getApiError } from '../lib/api'

export default function LoginPage({ onAuthenticated }) {
  const [form, setForm] = useState({ email: '', password: '', rememberMe: false })
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(event) {
    const { name, value, checked, type } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setError('')
    setInfo('')
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)
    try {
      await api.post('/auth/login', form)
      await onAuthenticated()
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="form-heading">
        <span className="eyebrow">WELCOME BACK</span>
        <h2>Sign in to Findly</h2>
        <p>Your campus community is right where you left it.</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {error && <div className="form-alert form-alert-error" role="alert"><span>!</span>{error}</div>}
        {info && <div className="form-alert form-alert-info" role="status">{info}</div>}
        <label className="field">
          <span className="field-label">Email address</span>
          <input type="email" name="email" value={form.email} onChange={update} placeholder="you@university.edu" autoComplete="email" required maxLength={254} />
        </label>
        <PasswordField value={form.password} onChange={update} />
        <div className="form-options">
          <label className="check-label"><input type="checkbox" name="rememberMe" checked={form.rememberMe} onChange={update} /><span className="custom-check" />Remember me</label>
          <button type="button" className="text-button" onClick={() => setInfo('Password reset is not available yet. Please contact your campus administrator.')}>Forgot password?</button>
        </div>
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? <><span className="spinner spinner-light" />Signing in…</> : <>Sign in <span aria-hidden="true">→</span></>}
        </button>
      </form>
      <p className="auth-switch">New to Findly? <Link to="/register">Create an account <span aria-hidden="true">→</span></Link></p>
      <div className="secure-note"><span aria-hidden="true">⌑</span> Your information is securely encrypted</div>
    </AuthLayout>
  )
}
