'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, Shell, useUser } from './shared.js'

const EMPTY_DRAFT = { id: null, title: '', body: '' }

export default function PostsPage() {
  const { user, ready } = useUser()
  const [posts, setPosts] = useState([])
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [error, setError] = useState('')

  const guard = (work) => async (...args) => {
    setError('')
    try {
      await work(...args)
    } catch (err) {
      setError(err.message)
    }
  }

  const loadPosts = guard(async () => setPosts(await api('/api/posts')))

  useEffect(() => {
    loadPosts()
  }, [])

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

  function startEdit(post) {
    setDraft({ id: post._id, title: post.title, body: post.body })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const canChange = (post) => user && (post.author?._id === user.id || user.role === 'admin')

  return (
    <Shell user={user} error={error}>
      <div className="column">
        {ready && !user && (
          <div className="banner">
            <span>Log in to write, edit and delete your own posts.</span>
            <Link href="/login" className="button">Log in</Link>
          </div>
        )}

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
                <button className="secondary" onClick={() => startEdit(post)}>Edit</button>
                <button className="danger" onClick={() => deletePost(post._id)}>Delete</button>
              </div>
            )}
          </article>
        ))}
      </div>
    </Shell>
  )
}
