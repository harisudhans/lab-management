import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import api, { getApiError } from '../lib/api'

const initialForm = { fullName: '', email: '', phone: '', password: '', confirmPassword: '', role: 'student', adminRegistrationKey: '' }

export default function RegisterPage({ onAuthenticated }) {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await api.post('/auth/register', form)
      await onAuthenticated()
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="form-heading">
        <span className="eyebrow">JOIN YOUR CAMPUS</span>
        <h2>Create your account</h2>
        <p>Get a little closer to finding what’s yours.</p>
      </div>
      <form className="auth-form register-form" onSubmit={submit}>
        {error && <div className="form-alert form-alert-error" role="alert"><span>!</span>{error}</div>}
        <label className="field">
          <span className="field-label">Full name</span>
          <input name="fullName" value={form.fullName} onChange={update} placeholder="Your full name" autoComplete="name" required minLength={2} maxLength={100} />
        </label>
        <label className="field">
          <span className="field-label">Email address</span>
          <input type="email" name="email" value={form.email} onChange={update} placeholder="you@university.edu" autoComplete="email" required maxLength={254} />
        </label>
        <label className="field">
          <span className="field-label">Phone number</span>
          <input type="tel" name="phone" value={form.phone} onChange={update} placeholder="+1 (555) 000-0000" autoComplete="tel" required minLength={7} maxLength={24} />
        </label>
        <label className="field">
          <span className="field-label">Account type</span>
          <select name="role" value={form.role} onChange={update}>
            <option value="student">Student</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        {form.role === 'admin' && (
          <label className="field">
            <span className="field-label">Administrator invitation key</span>
            <input type="password" name="adminRegistrationKey" value={form.adminRegistrationKey} onChange={update} autoComplete="off" required placeholder="Provided by your system owner" />
            <span className="field-hint">Admin accounts require an authorized invitation key.</span>
          </label>
        )}
        <PasswordField label="Password" name="password" value={form.password} onChange={update} autoComplete="new-password" minLength={8} />
        <PasswordField label="Confirm password" name="confirmPassword" value={form.confirmPassword} onChange={update} autoComplete="new-password" minLength={8} />
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? <><span className="spinner spinner-light" />Creating account…</> : <>Create account <span aria-hidden="true">→</span></>}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in <span aria-hidden="true">→</span></Link></p>
    </AuthLayout>
  )
}
