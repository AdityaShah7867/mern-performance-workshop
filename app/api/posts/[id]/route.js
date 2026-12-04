import mongoose from 'mongoose'
import { connect, Post } from '../../../../lib/db.js'
import { currentUser, deny, isFixed } from '../../../../lib/auth.js'
import { readPost } from '../route.js'

async function findPost(request, params) {
  const me = currentUser(request)
  if (!me) return { error: deny(401, 'Log in first') }

  const { id } = await params
  if (!mongoose.isValidObjectId(id)) return { error: deny(404, 'Post not found') }

  await connect()
  const post = await Post.findById(id)
  if (!post) return { error: deny(404, 'Post not found') }

  if (isFixed() && String(post.author) !== me.id && me.role !== 'admin') {
    return { error: deny(403, 'You can only change your own posts') }
  }

  return { post }
}

export async function PUT(request, { params }) {
  const { post, error } = await findPost(request, params)
  if (error) return error

  const fields = readPost(await request.json().catch(() => null))
  if (!fields) return deny(400, 'Title and body are required')

  Object.assign(post, fields)
  await post.save()
  return Response.json(post)
}

export async function DELETE(request, { params }) {
  const { post, error } = await findPost(request, params)
  if (error) return error

  await post.deleteOne()
  return Response.json({ deleted: true })
}
