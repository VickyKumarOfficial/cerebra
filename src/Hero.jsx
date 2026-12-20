import React, { useLayoutEffect, useRef } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'

export default function Hero() {
  const paper = useRef(null)
  useLayoutEffect(() => {
    const layer = paper.current
    const motion = '/assets/motion/motion.js'
    const moments = '/assets/moments/moments.js'
    import(/* @vite-ignore */ motion).then(({ refresh }) => refresh())
    const mounted = import(/* @vite-ignore */ moments).then(({ mount }) => mount(layer))
    return () => {
      mounted.then((effect) => effect?.destroy())
    }
  }, [])

  return (
    <section className="hero" data-enter="" aria-labelledby="hero-title">
      <div
        className="paper-light"
        aria-hidden="true"
        ref={paper}
        data-moment="cursor-spotlight"
        data-moment-opts='{"rest":[0.55,0.71],"radius":375,"grid":false}'
      />
      <div className="wrap cover-copy">
        <div>
          <h1 id="hero-title" data-enter-whole="">
            <span>Physical AI</span> <em>for robotics.</em>
          </h1>
          <p className="cover-deck">
            Test one task on your robot. See how the gripper responds when
            an object shifts, slips or changes shape.
          </p>
          <div className="cover-actions">
            <a className="cover-link" href="/solutions/">
              See solutions <ArrowRight size={17} />
            </a>
            <a className="cover-inspect" href="/pricing/">
              Compare plans <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
      <img
        className="cover-drawing"
        src="/art/ink/reach.webp"
        srcSet="/art/ink/reach-small.webp 828w, /art/ink/reach.webp 1536w"
        sizes="(max-width: 760px) 115vw, (max-width: 1000px) and (orientation: portrait) 720px, 69vw"
        width="1536"
        height="1024"
        fetchPriority="high"
        alt="A robotic fingertip rests on a vermilion ball."
      />
    </section>
  )
}
