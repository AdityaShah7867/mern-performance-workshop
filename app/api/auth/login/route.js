import bcrypt from 'bcryptjs'
import { connect, User } from '../../../../lib/db.js'
import { deny, isFixed, sign } from '../../../../lib/auth.js'

export async function POST(request) {
  const body = await request.json().catch(() => ({}))
  const email = String(body.email || '').toLowerCase().trim()
  const password = String(body.password || '')

  await connect()
  const user = await User.findOne({ email })
  if (!user || !(await bcrypt.compare(password, user.password))) return deny(401, 'Wrong email or password')

  const token = sign(user)

  if (isFixed()) {
    return Response.json({ token, user: { id: String(user._id), name: user.name, email: user.email, role: user.role } })
  }

  return Response.json({ token, user })
}
