import mongoose from 'mongoose'

export function connect() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/security_demo'
  globalThis._mongo ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 })
  return globalThis._mongo.catch((err) => {
    globalThis._mongo = undefined
    throw err
  })
}

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
})

const postSchema = new mongoose.Schema(
  {
    title: String,
    body: String,
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
export const Post = mongoose.models.Post || mongoose.model('Post', postSchema)
