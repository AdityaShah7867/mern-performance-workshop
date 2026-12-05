'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, Shell, useUser } from '../shared.js'

export default function AdminPage() {
  const { user, ready } = useUser()
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')

  const isAdmin = user?.role === 'admin'

  async function loadUsers() {
    setError('')
    try {
      setUsers(await api('/api/users'))
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (isAdmin) loadUsers()
  }, [isAdmin])

  async function deleteUser(id) {
    try {
      await api(`/api/users/${id}`, 'DELETE')
    } catch (err) {
      return setError(err.message)
    }
    await loadUsers()
  }

  return (
    <Shell user={user} error={error}>
      <div className="column">
        {ready && !isAdmin && (
          <div className="banner">
            <span>This page is for admins only.</span>
            <Link href={user ? '/' : '/login'} className="button">{user ? 'Back to posts' : 'Log in'}</Link>
          </div>
        )}

        {isAdmin && (
          <div className="card">
            <h2>Users</h2>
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
      </div>
    </Shell>
  )
}
