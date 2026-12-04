'use client'

import { useEffect, useState } from 'react'

const QUOTE_API_KEY = process.env.NEXT_PUBLIC_QUOTE_API_KEY
const EMPTY_DRAFT = { id: null, title: '', body: '' }

async function api(path, method = 'GET', body) {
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

export default function App() {
  const [user, setUser] = useState(null)
  const [posts, setPosts] = useState([])
  const [users, setUsers] = useState([])
  const [fixed, setFixed] = useState(false)
  const [quote, setQuote] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(EMPTY_DRAFT)

  const guard = (work) => async (...args) => {
    setError('')
    try {
      await work(...args)
    } catch (err) {
      setError(err.message)
    }
  }

  const loadPosts = guard(async () => setPosts(await api('/api/posts')))
  const loadUsers = guard(async () => setUsers(await api('/api/users')))

  useEffect(() => {
    const me = readToken()
    setUser(me)
    loadPosts()
    if (me?.role === 'admin') loadUsers()
    api('/api/mode').then((d) => setFixed(d.fixed)).catch(() => {})
    api(`/api/quote?key=${QUOTE_API_KEY}`).then((d) => setQuote(d.quote)).catch(() => {})
  }, [])

  const login = guard(async (event) => {
    event.preventDefault()
    const form = new FormData(event.target)
    const data = await api('/api/auth/login', 'POST', { email: form.get('email'), password: form.get('password') })
    localStorage.setItem('token', data.token)
    const me = readToken()
    setUser(me)
    if (me?.role === 'admin') loadUsers()
  })

  function logout() {
    localStorage.removeItem('token')
    setUser(null)
    setUsers([])
    setDraft(EMPTY_DRAFT)
  }

  const savePost = guard(async (event) => {
    event.preventDefault()
    const fields = { title: draft.title, body: draft.body }
    if (draft.id) await api(`/api/posts/${draft.id}`, 'PUT', fields)
    else await api('/api/posts', 'POST', fields)
    setDraft(EMPTY_DRAFT)
    await loadPosts()
  })

  const deletePost = guard(async (id) => {
    await api(`/api/posts/${id}`, 'DELETE')
    await loadPosts()
  })

  const deleteUser = guard(async (id) => {
    await api(`/api/users/${id}`, 'DELETE')
    await Promise.all([loadUsers(), loadPosts()])
  })

  const toggleMode = guard(async () => {
    const data = await api('/api/mode', 'POST')
    setFixed(data.fixed)
    await loadPosts()
    if (user?.role === 'admin') await loadUsers()
  })

  const canChange = (post) => user && (post.author?._id === user.id || user.role === 'admin')

  return (
    <main>
      <header>
        <div>
          <p className="eyebrow">Security workshop demo</p>
          <h1>Campus Blog</h1>
        </div>
        <div className="headerRight">
          <button className={`mode ${fixed ? 'fixed' : 'vulnerable'}`} onClick={toggleMode} aria-pressed={fixed}>
            API mode: {fixed ? 'Fixed' : 'Vulnerable'}
          </button>
          {user && (
            <div className="who">
              <span>
                {user.name} <span className="role">{user.role}</span>
              </span>
              <button className="link" onClick={logout}>Log out</button>
            </div>
          )}
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="layout">
        <div>
          {user && (
            <form className="card" onSubmit={savePost}>
              <h2>{draft.id ? 'Edit post' : 'Write a post'}</h2>
              <label>
                Title
                <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={120} required />
              </label>
              <label>
                Body
                <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={4} maxLength={5000} required />
              </label>
              <div className="row">
                <button type="submit">{draft.id ? 'Save changes' : 'Publish'}</button>
                {draft.id && <button type="button" className="secondary" onClick={() => setDraft(EMPTY_DRAFT)}>Cancel</button>}
              </div>
            </form>
          )}

          <h2 className="sectionTitle">Latest posts</h2>
          {posts.length === 0 && <p className="empty">No posts yet. Run "npm run seed" to add some.</p>}
          {posts.map((post) => (
            <article key={post._id} className="card">
              <h3>{post.title}</h3>
              <p className="meta">
                {post.author?.name || 'Deleted user'} · {new Date(post.createdAt).toLocaleDateString()}
              </p>
              <p>{post.body}</p>
              {canChange(post) && (
                <div className="row">
                  <button className="secondary" onClick={() => setDraft({ id: post._id, title: post.title, body: post.body })}>Edit</button>
                  <button className="danger" onClick={() => deletePost(post._id)}>Delete</button>
                </div>
              )}
            </article>
          ))}
        </div>

        <aside>
          {!user && (
            <form className="card" onSubmit={login}>
              <h2>Log in</h2>
              <label>
                Email
                <input name="email" type="email" autoComplete="username" required />
              </label>
              <label>
                Password
                <input name="password" type="password" autoComplete="current-password" required />
              </label>
              <button type="submit">Log in</button>
              <p className="hint">Demo accounts are listed in the README.</p>
            </form>
          )}

          {user?.role === 'admin' && (
            <div className="card">
              <h2>Admin: users</h2>
              <ul className="users">
                {users.map((u) => (
                  <li key={u._id}>
                    <span>
                      {u.name} <span className="role">{u.role}</span>
                      <br />
                      <small>{u.email}</small>
                    </span>
                    {u._id !== user.id && <button className="danger" onClick={() => deleteUser(u._id)}>Delete</button>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card quote">
            <h2>Tip of the day</h2>
            <p>{quote || '…'}</p>
          </div>
        </aside>
      </div>
    </main>
  )
}
