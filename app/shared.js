'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const QUOTE_API_KEY = process.env.NEXT_PUBLIC_QUOTE_API_KEY

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token')
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong')
  return data
}

function readToken() {
  try {
    const payload = localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const user = JSON.parse(atob(payload))
    return user.exp * 1000 > Date.now() ? user : null
  } catch {
    return null
  }
}

export function useUser() {
  const [state, setState] = useState({ user: null, ready: false })
  useEffect(() => setState({ user: readToken(), ready: true }), [])
  return state
}

export function Shell({ user, error, children }) {
  const pathname = usePathname()
  const [fixed, setFixed] = useState(false)
  const [quote, setQuote] = useState('')

  useEffect(() => {
    api('/api/mode').then((d) => setFixed(d.fixed)).catch(() => {})
    api(`/api/quote?key=${QUOTE_API_KEY}`).then((d) => setQuote(d.quote)).catch(() => {})
  }, [])

  async function toggleMode() {
    await api('/api/mode', 'POST').catch(() => {})
    window.location.reload()
  }

  function logout() {
    localStorage.removeItem('token')
    window.location.href = '/'
  }

  const link = (href, label) => (
    <Link href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
  )

  return (
    <main>
      <header>
        <Link href="/" className="brand">
          <span className="eyebrow">Security workshop demo</span>
          <span className="logo">Campus Blog</span>
        </Link>
        <nav>
          {link('/', 'Posts')}
          {user?.role === 'admin' && link('/admin', 'Admin')}
        </nav>
        <div className="headerRight">
          <button className={`mode ${fixed ? 'fixed' : 'vulnerable'}`} onClick={toggleMode} aria-pressed={fixed}>
            API mode: {fixed ? 'Fixed' : 'Vulnerable'}
          </button>
          {user ? (
            <div className="who">
              <span>
                {user.name} <span className="role">{user.role}</span>
              </span>
              <button className="link" onClick={logout}>Log out</button>
            </div>
          ) : (
            pathname !== '/login' && <Link href="/login" className="button">Log in</Link>
          )}
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      {children}

      <footer>
        <strong>Tip of the day</strong>
        <span>{quote || '…'}</span>
      </footer>
    </main>
  )
}
