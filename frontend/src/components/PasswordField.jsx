import { useState } from 'react'

export default function PasswordField({ label = 'Password', name = 'password', value, onChange, autoComplete = 'current-password', required = true, minLength }) {
  const [visible, setVisible] = useState(false)
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="password-wrap">
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          placeholder="Enter your password"
        />
        <button className="password-toggle" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </span>
    </label>
  )
}
