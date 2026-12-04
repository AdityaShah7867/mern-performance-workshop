import jwt from 'jsonwebtoken'

const secret = () => process.env.JWT_SECRET || 'dev-only-secret'

export const sign = (user) =>
  jwt.sign({ id: String(user._id), name: user.name, email: user.email, role: user.role }, secret(), { expiresIn: '2h' })

export function currentUser(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
  try {
    return token ? jwt.verify(token, secret()) : null
  } catch {
    return null
  }
}

export const isFixed = () => globalThis._fixed === true
export const setFixed = (value) => {
  globalThis._fixed = value
}

export const deny = (status, error) => Response.json({ error }, { status })
