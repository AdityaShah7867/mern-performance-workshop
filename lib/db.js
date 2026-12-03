import mongoose from 'mongoose'

export function connect() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/perf_demo'
  globalThis._mongo ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 })
  return globalThis._mongo.catch((err) => {
    globalThis._mongo = undefined
    throw err
  })
}

const opts = { autoIndex: false }

const userSchema = new mongoose.Schema({ name: String, email: String }, opts)

const postSchema = new mongoose.Schema(
  {
    title: String,
    body: String,
    category: String,
    likes: Number,
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: Date,
  },
  opts
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
export const Post = mongoose.models.Post || mongoose.model('Post', postSchema)
