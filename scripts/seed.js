import mongoose from 'mongoose'
import nextEnv from '@next/env'
import { connect, User, Post } from '../lib/db.js'

nextEnv.loadEnvConfig(process.cwd())

const TOTAL = Number(process.argv[2]) || 200_000
const USERS = 1_000
const BATCH = 10_000

if (!Number.isInteger(TOTAL) || TOTAL < 1) {
  console.error('Usage: npm run seed -- <number of posts>   e.g. npm run seed -- 50000')
  process.exit(1)
}

const CATEGORIES = ['tech', 'sports', 'music', 'travel', 'food', 'movies', 'gaming', 'science', 'fashion', 'finance']
const WORDS = 'server request cache index query react node mongo express deploy latency scale users traffic database memory bundle render state route'.split(' ')
const TWO_YEARS = 2 * 365 * 24 * 60 * 60 * 1000

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const sentence = (n) => Array.from({ length: n }, () => pick(WORDS)).join(' ')

const started = Date.now()

try {
  await connect()
} catch {
  console.error('Could not reach MongoDB. Is it running? See "Start MongoDB" in README.md')
  process.exit(1)
}

await mongoose.connection.dropDatabase()

const users = Array.from({ length: USERS }, (_, i) => ({
  _id: new mongoose.Types.ObjectId(),
  name: `User ${i + 1}`,
  email: `user${i + 1}@example.com`,
}))
await User.collection.insertMany(users)
console.log(`users  ${USERS}`)

for (let done = 0; done < TOTAL; done += BATCH) {
  const size = Math.min(BATCH, TOTAL - done)
  const posts = Array.from({ length: size }, (_, i) => ({
    title: `${sentence(4)} #${done + i + 1}`,
    body: sentence(80),
    category: pick(CATEGORIES),
    likes: Math.floor(Math.random() * 5000),
    author: pick(users)._id,
    createdAt: new Date(Date.now() - Math.random() * TWO_YEARS),
  }))
  await Post.collection.insertMany(posts, { ordered: false })
  process.stdout.write(`\rposts  ${done + size} / ${TOTAL}`)
}

const stats = await Post.collection.estimatedDocumentCount()
console.log(`\nDone in ${((Date.now() - started) / 1000).toFixed(1)}s. ${stats} posts, no indexes except _id.`)
console.log('Next: npm run dev, then open http://localhost:3000')

await mongoose.disconnect()
