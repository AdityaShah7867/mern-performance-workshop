'use client'

import { useEffect, useState } from 'react'

async function call(url, options) {
  try {
    const res = await fetch(url, options)
    return await res.json()
  } catch {
    return { error: 'Could not reach the server.' }
  }
}

function summary(list) {
  const slow = list.findLast((r) => r.kind === 'slow')
  const fast = list.findLast((r) => r.kind === 'fast')
  if (!slow || !fast) return null
  const parts = []
  const speed = slow.ms / Math.max(fast.ms, 0.1)
  if (speed >= 1.5) parts.push(`${speed >= 10 ? Math.round(speed) : speed.toFixed(1)}× faster`)
  if (slow.kb > fast.kb && fast.kb > 0) parts.push(`${Math.round(slow.kb / fast.kb).toLocaleString()}× smaller payload`)
  if (slow.plan && fast.plan && fast.plan.examined > 0)
    parts.push(`${Math.round(slow.plan.examined / fast.plan.examined).toLocaleString()}× fewer documents read`)
  return parts.join(' · ') || null
}

export default function Runner({ scenarios }) {
  const [rows, setRows] = useState({})
  const [busy, setBusy] = useState(null)
  const [db, setDb] = useState(null)
  const [error, setError] = useState(null)
  const [active, setActive] = useState(scenarios[0].id)

  useEffect(() => {
    call('/api/index').then((d) => {
      if (d.error) return setError(d.error)
      setDb(d)
      if (!d.posts) setError('The database is empty. Run "npm run seed" and reload.')
    })
  }, [])

  async function run(scenario, variant) {
    setBusy(`${scenario.id}:${variant.id}`)
    const result = await call(`/api/run?case=${scenario.id}&variant=${variant.id}`)
    setBusy(null)
    if (result.error) return setError(result.error)
    const isIndex = scenario.id === 'index'
    const row = {
      ...result,
      label: isIndex ? `Index ${db?.on ? 'ON' : 'OFF'}` : variant.label,
      kind: isIndex ? (db?.on ? 'fast' : 'slow') : variant.id,
    }
    setRows((prev) => ({ ...prev, [scenario.id]: [...(prev[scenario.id] || []), row] }))
  }

  async function toggleIndex() {
    setBusy('toggle')
    const result = await call('/api/index', { method: 'POST' })
    setBusy(null)
    if (result.error) return setError(result.error)
    setDb((prev) => ({ ...prev, on: result.on }))
  }

  const scenario = scenarios.find((s) => s.id === active)
  const list = rows[active] || []
  const max = Math.max(...list.map((r) => r.ms), 1)
  const verdict = summary(list)

  return (
    <>
      <dl className="stats">
        <div><dt>Posts</dt><dd>{db ? db.posts.toLocaleString() : '…'}</dd></div>
        <div><dt>Users</dt><dd>{db ? db.users.toLocaleString() : '…'}</dd></div>
        <div><dt>Data size</dt><dd>{db ? `${db.dataMB} MB` : '…'}</dd></div>
        <div>
          <dt>Index on posts</dt>
          <dd className={db?.on ? 'fast' : 'slow'}>{db ? (db.on ? 'ON' : 'OFF') : '…'}</dd>
        </div>
      </dl>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="tabs" role="tablist">
        {scenarios.map((s) => (
          <button key={s.id} role="tab" aria-selected={s.id === active} className="tab" onClick={() => setActive(s.id)}>
            {s.title}
          </button>
        ))}
      </div>

      <section>
        <p className="why">{scenario.why}</p>

        <div className="variants">
          {scenario.variants.map((variant) => (
            <div key={variant.id} className="variant">
              {variant.id !== 'run' && <span className={`badge ${variant.id}`}>{variant.id}</span>}
              <pre>{variant.code}</pre>
              <button onClick={() => run(scenario, variant)} disabled={busy !== null}>
                {busy === `${scenario.id}:${variant.id}` ? 'Running…' : `Run: ${variant.label.replace(/^(Slow|Fast): /, '')}`}
              </button>
            </div>
          ))}
          {scenario.id === 'index' && (
            <div className="variant">
              <pre>{`db.posts.createIndex({\n  category: 1,\n  createdAt: -1\n})`}</pre>
              <button className="secondary" onClick={toggleIndex} disabled={busy !== null || !db}>
                {busy === 'toggle' ? 'Working…' : db?.on ? 'Drop the index' : 'Create the index'}
              </button>
            </div>
          )}
        </div>

        {list.length === 0 ? (
          <p className="empty">Run a query to see its time, documents and payload here.</p>
        ) : (
          <div className="results">
            <div className="resultsHead">
              <h2>Results</h2>
              <button className="link" onClick={() => setRows((prev) => ({ ...prev, [active]: [] }))}>Clear</button>
            </div>
            {verdict && <p className="verdict">{verdict}</p>}
            <table>
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Time</th>
                  <th></th>
                  <th>Docs returned</th>
                  <th>Payload</th>
                  {scenario.id === 'index' && <th>Plan</th>}
                </tr>
              </thead>
              <tbody>
                {list.map((row, i) => (
                  <tr key={i}>
                    <td><span className={`badge ${row.kind}`}>{row.label}</span></td>
                    <td className="num">{row.ms} ms</td>
                    <td className="barcell">
                      <div className={`bar ${row.kind}`} style={{ width: `${Math.max((row.ms / max) * 100, 1)}%` }} />
                    </td>
                    <td className="num">{row.docs.toLocaleString()}</td>
                    <td className="num">{row.kb.toLocaleString()} KB</td>
                    {scenario.id === 'index' && (
                      <td>{row.plan.stage}, {row.plan.examined.toLocaleString()} docs read</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
