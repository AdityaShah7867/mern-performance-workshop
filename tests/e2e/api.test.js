import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { after, before, describe, test } from 'node:test'

const BASE = process.env.BASE_URL || 'http://localhost:3000'

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, data: await res.json().catch(() => ({})) }
}

const login = (name) => call('/api/auth/login', { method: 'POST', body: { email: `${name}@example.com`, password: `${name}123` } })

async function setMode(fixed) {
  const { data } = await call('/api/mode')
  if (data.fixed !== fixed) await call('/api/mode', { method: 'POST' })
}

const seed = () => execSync('node scripts/seed.js', { stdio: 'ignore' })

before(async () => {
  try {
    await fetch(BASE + '/api/mode')
  } catch {
    throw new Error(`The app is not running at ${BASE}. Start it with "npm run dev" first.`)
  }
  seed()
})

after(async () => {
  await setMode(false)
  seed()
})

describe('login', () => {
  test('correct password returns a token', async () => {
    const { status, data } = await login('alice')
    assert.equal(status, 200)
    assert.equal(data.token.split('.').length, 3)
  })

  test('wrong password is refused', async () => {
    const { status } = await call('/api/auth/login', { method: 'POST', body: { email: 'alice@example.com', password: 'wrong' } })
    assert.equal(status, 401)
  })

  test('unknown email is refused', async () => {
    const { status } = await call('/api/auth/login', { method: 'POST', body: { email: 'nobody@example.com', password: 'alice123' } })
    assert.equal(status, 401)
  })

  test('an injection object instead of a password is refused', async () => {
    const { status } = await call('/api/auth/login', { method: 'POST', body: { email: { $ne: null }, password: { $ne: null } } })
    assert.equal(status, 401)
  })
})

describe('posts: create, read, update, delete', () => {
  let token
  let postId

  before(async () => {
    token = (await login('alice')).data.token
  })

  test('anyone can read posts', async () => {
    const { status, data } = await call('/api/posts')
    assert.equal(status, 200)
    assert.equal(data.length, 5)
  })

  test('creating a post needs a login', async () => {
    const { status } = await call('/api/posts', { method: 'POST', body: { title: 'Hi', body: 'There' } })
    assert.equal(status, 401)
  })

  test('a post needs a title and a body', async () => {
    const { status } = await call('/api/posts', { method: 'POST', token, body: { title: '', body: '' } })
    assert.equal(status, 400)
  })

  test('a logged-in user can create a post', async () => {
    const { status, data } = await call('/api/posts', { method: 'POST', token, body: { title: 'E2E post', body: 'Written by a test' } })
    assert.equal(status, 201)
    postId = data._id
  })

  test('the new post shows up in the list', async () => {
    const { data } = await call('/api/posts')
    assert.ok(data.some((post) => post._id === postId && post.title === 'E2E post'))
  })

  test('the author can update the post', async () => {
    const { status, data } = await call(`/api/posts/${postId}`, { method: 'PUT', token, body: { title: 'E2E post edited', body: 'Changed' } })
    assert.equal(status, 200)
    assert.equal(data.title, 'E2E post edited')
  })

  test('the author can delete the post', async () => {
    const { status } = await call(`/api/posts/${postId}`, { method: 'DELETE', token })
    assert.equal(status, 200)
    const { data } = await call('/api/posts')
    assert.ok(!data.some((post) => post._id === postId))
  })

  test('a post that does not exist returns 404', async () => {
    const { status } = await call('/api/posts/000000000000000000000000', { method: 'DELETE', token })
    assert.equal(status, 404)
  })
})

describe('vulnerable mode: the four holes are open', () => {
  let alice

  before(async () => {
    await setMode(false)
    alice = (await login('alice')).data
  })

  test('login response leaks the password hash', async () => {
    assert.ok(alice.user.password.startsWith('$2'))
  })

  test('public post list leaks every author password hash', async () => {
    const { data } = await call('/api/posts')
    assert.ok(data.every((post) => post.author.password))
  })

  test('a normal user can list all users with their hashes', async () => {
    const { status, data } = await call('/api/users', { token: alice.token })
    assert.equal(status, 200)
    assert.ok(data.every((user) => user.password))
  })

  test('a normal user can edit someone else\'s post', async () => {
    const bobPost = (await call('/api/posts')).data.find((post) => post.author.name === 'Bob')
    const { status } = await call(`/api/posts/${bobPost._id}`, { method: 'PUT', token: alice.token, body: { title: bobPost.title, body: bobPost.body } })
    assert.equal(status, 200)
  })

  test('a normal user gets past the admin check on deleting users', async () => {
    const { status } = await call('/api/users/000000000000000000000000', { method: 'DELETE', token: alice.token })
    assert.equal(status, 404)
  })
})

describe('fixed mode: the holes are closed', () => {
  let alice
  let admin

  before(async () => {
    await setMode(true)
    alice = (await login('alice')).data
    admin = (await login('admin')).data
  })

  test('login response has no password', async () => {
    assert.deepEqual(Object.keys(alice.user).sort(), ['email', 'id', 'name', 'role'])
  })

  test('public post list shows only the author id and name', async () => {
    const { data } = await call('/api/posts')
    assert.ok(data.every((post) => Object.keys(post.author).sort().join() === '_id,name'))
  })

  test('a normal user cannot list users', async () => {
    const { status } = await call('/api/users', { token: alice.token })
    assert.equal(status, 403)
  })

  test('a logged-out visitor cannot list users', async () => {
    const { status } = await call('/api/users')
    assert.equal(status, 401)
  })

  test('a normal user cannot edit someone else\'s post', async () => {
    const bobPost = (await call('/api/posts')).data.find((post) => post.author.name === 'Bob')
    const { status } = await call(`/api/posts/${bobPost._id}`, { method: 'PUT', token: alice.token, body: { title: 'Hacked', body: 'Hacked' } })
    assert.equal(status, 403)
  })

  test('a normal user cannot delete someone else\'s post', async () => {
    const bobPost = (await call('/api/posts')).data.find((post) => post.author.name === 'Bob')
    const { status } = await call(`/api/posts/${bobPost._id}`, { method: 'DELETE', token: alice.token })
    assert.equal(status, 403)
  })

  test('a normal user cannot delete a user', async () => {
    const { status } = await call('/api/users/000000000000000000000000', { method: 'DELETE', token: alice.token })
    assert.equal(status, 403)
  })

  test('an admin can list users, without password hashes', async () => {
    const { status, data } = await call('/api/users', { token: admin.token })
    assert.equal(status, 200)
    assert.equal(data.length, 3)
    assert.ok(data.every((user) => !user.password))
  })

  test('an admin can edit any post', async () => {
    const bobPost = (await call('/api/posts')).data.find((post) => post.author.name === 'Bob')
    const { status } = await call(`/api/posts/${bobPost._id}`, { method: 'PUT', token: admin.token, body: { title: bobPost.title, body: bobPost.body } })
    assert.equal(status, 200)
  })

  test('an admin can delete a user', async () => {
    const bob = (await call('/api/users', { token: admin.token })).data.find((user) => user.name === 'Bob')
    const { status } = await call(`/api/users/${bob._id}`, { method: 'DELETE', token: admin.token })
    assert.equal(status, 200)
    const remaining = (await call('/api/users', { token: admin.token })).data
    assert.equal(remaining.length, 2)
  })
})

describe('quote API key', () => {
  test('a request without the key is refused', async () => {
    const { status } = await call('/api/quote')
    assert.equal(status, 401)
  })

  test('a request with a wrong key is refused', async () => {
    const { status } = await call('/api/quote?key=wrong')
    assert.equal(status, 401)
  })
})
