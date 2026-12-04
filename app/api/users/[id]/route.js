import mongoose from 'mongoose'
import { connect, User } from '../../../../lib/db.js'
import { currentUser, deny, isFixed } from '../../../../lib/auth.js'

export async function DELETE(request, { params }) {
  const me = currentUser(request)
  if (!me) return deny(401, 'Log in first')

  if (isFixed() && me.role !== 'admin') return deny(403, 'Admins only')

  const { id } = await params
  if (!mongoose.isValidObjectId(id)) return deny(404, 'User not found')

  await connect()
  const result = await User.deleteOne({ _id: id })
  if (!result.deletedCount) return deny(404, 'User not found')
  return Response.json({ deleted: true })
}
