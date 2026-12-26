import React, { useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useStage } from './CatchStudy'
import { useMediaQuery } from './motion'
import './enterprise.css'

const brief = [
  'The tasks, starting with the one whose failures cost you most',
  'The robots, grippers, sensors and controllers at each site',
  'Your security, procurement and data handling requirements',
  'Who decides that a trial has passed, and what they need to see',
]

// "full" adds the brief checklist on the pricing page. Every other page links there.
export default function Enterprise({ full = false }) {
  const canvas = useRef(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [live, setLive] = useState(false)
  useStage(canvas, async () => {
    const { playFleet } = await import('./catch/fleet')
    return () => playFleet(canvas.current, { still: reduced, onReady: () => setLive(true), onLost: () => setLive(false) })
  }, [reduced])

  return (
    <section className="enterprise" id={full ? 'enterprise' : undefined} aria-labelledby="enterprise-title" data-live={live || undefined}>
      <div className="wrap enterprise-spread">
        <h2 id="enterprise-title">For teams running more than one robot</h2>
        <p>
          Put every task, site and robot type in one brief. We scope them
          together, agree what each trial has to prove and quote the program by
          milestone.
        </p>
        {full && (
          <div className="enterprise-brief">
            <h3>What to put in the brief</h3>
            <ul>
              {brief.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        )}
        <div className="cover-actions">
          <a className="cover-link" href="/contact/?plan=enterprise">
            {import.meta.env.VITE_CONTACT_EMAIL ? 'Contact us about enterprise' : 'Start an enterprise brief'} <ArrowRight size={17} />
          </a>
          {!full && <a className="text-link" href="/pricing/#enterprise">What to include</a>}
        </div>
      </div>
      <div className="enterprise-stage">
        <picture>
          <source media="(max-width: 900px)" srcSet="/art/ink/fleet-tall.webp" />
          <img src="/art/ink/fleet.webp" width="1440" height="780" loading="lazy"
            alt="A long line of identical engraved robot arms. The nearest one holds a white ball." />
        </picture>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
    </section>
  )
}
