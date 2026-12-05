'use client'

import { useEffect, useState } from 'react'
import { api, Shell, useUser } from '../shared.js'

const DEMO_ACCOUNTS = [
  { label: 'Alice', role: 'user', email: 'alice@example.com', password: 'alice123' },
  { label: 'Bob', role: 'user', email: 'bob@example.com', password: 'bob123' },
  { label: 'Admin', role: 'admin', email: 'admin@example.com', password: 'admin123' },
]

export default function LoginPage() {
  const { user, ready } = useUser()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (ready && user) window.location.href = '/'
  }, [ready, user])

  async function login(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const data = await api('/api/auth/login', 'POST', form)
      localStorage.setItem('token', data.token)
      window.location.href = '/'
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Shell user={user} error={error}>
      <div className="narrow">
        <form className="card" onSubmit={login}>
          <h2>Log in</h2>
          <label>
            Email
            <input type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label>
            Password
            <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
          <button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>

        <div className="card">
          <h2>Demo accounts</h2>
          <p className="hint">Click one to fill the form, then press Log in. These exist only in your local database.</p>
          <div className="row">
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type="button" className="secondary" onClick={() => setForm({ email: account.email, password: account.password })}>
                {account.label} <span className="role">{account.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  )
}
