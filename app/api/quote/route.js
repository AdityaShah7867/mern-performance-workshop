import { deny } from '../../../lib/auth.js'

export const dynamic = 'force-dynamic'

const QUOTES = [
  'Never trust anything that comes from the browser.',
  'Hiding a button is not the same as locking a door.',
  'A token is signed, not secret.',
  'If the frontend can read it, so can the user.',
  'Check who is asking, every single time.',
]

export function GET(request) {
  const key = new URL(request.url).searchParams.get('key')
  if (!key || key !== process.env.NEXT_PUBLIC_QUOTE_API_KEY) return deny(401, 'Missing or wrong API key')
  return Response.json({ quote: QUOTES[Math.floor(Math.random() * QUOTES.length)] })
}
