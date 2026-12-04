import { connect, User } from '../../../lib/db.js'
import { currentUser, deny, isFixed } from '../../../lib/auth.js'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const me = currentUser(request)
  if (!me) return deny(401, 'Log in first')

  await connect()

  if (isFixed()) {
    if (me.role !== 'admin') return deny(403, 'Admins only')
    return Response.json(await User.find().select('name email role').lean())
  }

  return Response.json(await User.find().lean())
}
