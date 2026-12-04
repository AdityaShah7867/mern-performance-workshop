import { connect, Post } from '../../../lib/db.js'
import { currentUser, deny, isFixed } from '../../../lib/auth.js'

export const dynamic = 'force-dynamic'

export function readPost(body) {
  const title = String(body?.title || '').trim().slice(0, 120)
  const text = String(body?.body || '').trim().slice(0, 5000)
  return title && text ? { title, body: text } : null
}

export async function GET() {
  await connect()
  const query = Post.find().sort({ createdAt: -1 })

  if (isFixed()) {
    return Response.json(await query.populate('author', 'name').lean())
  }

  return Response.json(await query.populate('author').lean())
}

export async function POST(request) {
  const me = currentUser(request)
  if (!me) return deny(401, 'Log in first')

  const fields = readPost(await request.json().catch(() => null))
  if (!fields) return deny(400, 'Title and body are required')

  await connect()
  const post = await Post.create({ ...fields, author: me.id })
  return Response.json(post, { status: 201 })
}
