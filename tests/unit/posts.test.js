import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readPost } from '../../app/api/posts/route.js'

test('readPost accepts a title and body', () => {
  assert.deepEqual(readPost({ title: 'Hello', body: 'World' }), { title: 'Hello', body: 'World' })
})

test('readPost trims spaces', () => {
  assert.deepEqual(readPost({ title: '  Hello  ', body: '  World  ' }), { title: 'Hello', body: 'World' })
})

test('readPost rejects a missing title', () => {
  assert.equal(readPost({ body: 'World' }), null)
})

test('readPost rejects a missing body', () => {
  assert.equal(readPost({ title: 'Hello' }), null)
})

test('readPost rejects blank fields', () => {
  assert.equal(readPost({ title: '   ', body: '   ' }), null)
})

test('readPost rejects an empty request', () => {
  assert.equal(readPost(null), null)
  assert.equal(readPost(undefined), null)
})

test('readPost cuts the title at 120 characters and the body at 5000', () => {
  const post = readPost({ title: 'a'.repeat(500), body: 'b'.repeat(9000) })
  assert.equal(post.title.length, 120)
  assert.equal(post.body.length, 5000)
})

test('readPost ignores extra fields such as author', () => {
  const post = readPost({ title: 'Hello', body: 'World', author: 'someone-else', role: 'admin' })
  assert.deepEqual(Object.keys(post), ['title', 'body'])
})

test('readPost turns non-string values into strings', () => {
  const post = readPost({ title: { $ne: null }, body: 42 })
  assert.equal(typeof post.title, 'string')
  assert.equal(post.body, '42')
})
