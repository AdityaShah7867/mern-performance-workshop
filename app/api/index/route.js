import mongoose from 'mongoose'
import { connect, Post, User } from '../../../lib/db.js'
import { INDEX_NAME, INDEX_SPEC } from '../../../lib/scenarios.js'

export const dynamic = 'force-dynamic'

async function isOn() {
  await connect()
  const indexes = await Post.collection.indexes().catch(() => [])
  return indexes.some((i) => i.name === INDEX_NAME)
}

async function respond(work) {
  try {
    return Response.json(await work())
  } catch (err) {
    return Response.json({ error: `Database error: ${err.message}` }, { status: 500 })
  }
}

export const GET = () =>
  respond(async () => {
    const on = await isOn()
    const [posts, users, stats] = await Promise.all([
      Post.estimatedDocumentCount(),
      User.estimatedDocumentCount(),
      mongoose.connection.db.command({ collStats: Post.collection.name }).catch(() => ({ size: 0 })),
    ])
    return { on, posts, users, dataMB: Math.round(stats.size / 1048576) }
  })

export const POST = () =>
  respond(async () => {
    const on = await isOn()
    if (on) await Post.collection.dropIndex(INDEX_NAME)
    else await Post.collection.createIndex(INDEX_SPEC)
    return { on: !on }
  })
