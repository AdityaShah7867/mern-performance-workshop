import assert from 'node:assert/strict'
import { test } from 'node:test'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'unit-test-secret'

const { sign, currentUser, isFixed, setFixed, deny } = await import('../../lib/auth.js')

const alice = { _id: 'abc123', name: 'Alice', email: 'alice@example.com', role: 'user', password: 'hash' }
const requestWith = (token) => new Request('http://test.local', { headers: token ? { authorization: `Bearer ${token}` } : {} })

test('sign puts id, name, email and role in the token', () => {
  const payload = jwt.decode(sign(alice))
  assert.equal(payload.id, 'abc123')
  assert.equal(payload.name, 'Alice')
  assert.equal(payload.email, 'alice@example.com')
  assert.equal(payload.role, 'user')
})

test('sign never puts the password in the token', () => {
  assert.equal(jwt.decode(sign(alice)).password, undefined)
})

test('token expires in two hours', () => {
  const payload = jwt.decode(sign(alice))
  assert.equal(payload.exp - payload.iat, 2 * 60 * 60)
})

test('currentUser reads a valid token', () => {
  assert.equal(currentUser(requestWith(sign(alice))).email, 'alice@example.com')
})

test('currentUser returns null without a token', () => {
  assert.equal(currentUser(requestWith()), null)
})

test('currentUser rejects a token signed with another secret', () => {
  const forged = jwt.sign({ id: 'abc123', role: 'admin' }, 'wrong-secret')
  assert.equal(currentUser(requestWith(forged)), null)
})

test('currentUser rejects a token whose role was edited', () => {
  const [header, payload, signature] = sign(alice).split('.')
  const edited = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, 'base64url')), role: 'admin' })).toString('base64url')
  assert.equal(currentUser(requestWith(`${header}.${edited}.${signature}`)), null)
})

test('currentUser rejects an expired token', () => {
  const expired = jwt.sign({ id: 'abc123' }, 'unit-test-secret', { expiresIn: -10 })
  assert.equal(currentUser(requestWith(expired)), null)
})

test('currentUser rejects garbage', () => {
  assert.equal(currentUser(requestWith('not-a-token')), null)
})

test('mode starts vulnerable and can be switched', () => {
  setFixed(false)
  assert.equal(isFixed(), false)
  setFixed(true)
  assert.equal(isFixed(), true)
  setFixed(false)
})

test('deny builds a JSON error response', async () => {
  const response = deny(403, 'Admins only')
  assert.equal(response.status, 403)
  assert.deepEqual(await response.json(), { error: 'Admins only' })
})
