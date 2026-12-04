import { isFixed, setFixed } from '../../../lib/auth.js'

export const dynamic = 'force-dynamic'

export const GET = () => Response.json({ fixed: isFixed() })

export function POST() {
  setFixed(!isFixed())
  return Response.json({ fixed: isFixed() })
}
