import { connect } from '../../../lib/db.js'
import { scenarios } from '../../../lib/scenarios.js'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const params = new URL(request.url).searchParams
  const variant = scenarios
    .find((s) => s.id === params.get('case'))
    ?.variants.find((v) => v.id === params.get('variant'))
  if (!variant) return Response.json({ error: 'Unknown case or variant' }, { status: 404 })

  try {
    await connect()
    const start = performance.now()
    const docs = await variant.run()
    const ms = performance.now() - start

    let plan
    if (variant.explain) {
      const explained = await variant.explain()
      plan = {
        stage: JSON.stringify(explained.queryPlanner.winningPlan).includes('IXSCAN') ? 'IXSCAN' : 'COLLSCAN',
        examined: explained.executionStats.totalDocsExamined,
      }
    }

    return Response.json({
      ms: Math.round(ms * 10) / 10,
      docs: docs.length,
      kb: Math.round(Buffer.byteLength(JSON.stringify(docs)) / 1024),
      plan,
    })
  } catch (err) {
    return Response.json({ error: `Database error: ${err.message}` }, { status: 500 })
  }
}
