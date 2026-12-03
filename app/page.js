import { scenarios } from '../lib/scenarios.js'
import Runner from './Runner.js'

export default function Page() {
  const plain = scenarios.map(({ id, title, why, variants }) => ({
    id,
    title,
    why,
    variants: variants.map(({ id, label, code }) => ({ id, label, code })),
  }))

  return (
    <main>
      <p className="eyebrow">MERN performance demo</p>
      <h1>Correct is not the same as fast</h1>
      <p className="lede">
        Every query on this page returns the right answer. Run each one and watch the time, the rows and the payload.
      </p>
      <Runner scenarios={plain} />
    </main>
  )
}
