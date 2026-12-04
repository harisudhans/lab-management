import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function AuthLayout({ children, mode }) {
  const [year] = useState(() => new Date().getFullYear())
  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand brand-light" to="/" aria-label="Findly home">
          <span className="brand-mark">f</span>
          <span>findly<span className="brand-dot">.</span></span>
        </Link>
        <div className="aside-copy">
          <span className="eyebrow eyebrow-light">CAMPUS, CONNECTED</span>
          <h1>Lost something?<br />Found your way.</h1>
          <p>One thoughtful place to bring lost things and the people looking for them back together.</p>
        </div>
        <div className="aside-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="art-card art-card-main"><span className="art-bag">⌕</span><strong>Every item has a way home.</strong><span>AI-powered campus matching</span></div>
          <div className="art-card art-card-small"><span className="mini-avatar">✦</span><span>It found its owner</span><b>Just now</b></div>
          <span className="spark spark-one">✦</span><span className="spark spark-two">✳</span>
        </div>
        <p className="aside-footer">A little less lost. A lot more found.</p>
      </aside>
      <section className="auth-content">
        <div className="auth-mobile-brand"><Link className="brand" to="/"><span className="brand-mark">f</span><span>findly<span className="brand-dot">.</span></span></Link></div>
        <div className={`auth-form-wrap ${mode === 'register' ? 'auth-form-wrap-register' : ''}`}>{children}</div>
        <footer className="auth-legal">© {year} Findly · Made for campus communities</footer>
      </section>
    </main>
  )
}
