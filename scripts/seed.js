import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import nextEnv from '@next/env'
import { connect, User, Post } from '../lib/db.js'

nextEnv.loadEnvConfig(process.cwd())

const ACCOUNTS = [
  { name: 'Admin', email: 'admin@example.com', password: 'admin123', role: 'admin' },
  { name: 'Alice', email: 'alice@example.com', password: 'alice123', role: 'user' },
  { name: 'Bob', email: 'bob@example.com', password: 'bob123', role: 'user' },
]

const POSTS = [
  ['Admin', 'Welcome to Campus Blog', 'This is where the college posts announcements. Log in to write your own post.'],
  ['Alice', 'Notes from the MERN workshop', 'We built a full app in two days. Express for the API, MongoDB for data and React for the screen.'],
  ['Bob', 'Hackathon team needed', 'Looking for two teammates for the hackathon next month. I can do backend. Message me if interested.'],
  ['Alice', 'Library hours during exams', 'The library stays open until midnight for the next three weeks. Bring your ID card.'],
  ['Bob', 'My first deployed project', 'I put my workshop project online last night. It works on my phone too. Feedback is welcome.'],
]

try {
  await connect()
} catch {
  console.error('Could not reach MongoDB. Is it running? See "Start MongoDB" in README.md')
  process.exit(1)
}

await mongoose.connection.dropDatabase()

const users = await User.create(ACCOUNTS.map((a) => ({ ...a, password: bcrypt.hashSync(a.password, 10) })))
const byName = Object.fromEntries(users.map((u) => [u.name, u._id]))

for (const [author, title, body] of POSTS) {
  await Post.create({ title, body, author: byName[author] })
}

console.log(`Seeded ${users.length} users and ${POSTS.length} posts.\n`)
console.table(ACCOUNTS.map(({ email, password, role }) => ({ email, password, role })))
console.log('Next: npm run dev, then open http://localhost:3000')

await mongoose.disconnect()
