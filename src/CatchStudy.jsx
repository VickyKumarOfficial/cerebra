import React, { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useMediaQuery } from './motion'
import './catch.css'

const modes = [
  ['predict', 'Predict'],
  ['react', 'React'],
]

// Load the simulation only when the section is about to be seen.
export function useStage(ref, start, deps, onFail) {
  useEffect(() => {
    let stage
    let active = true
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      start().then((mount) => {
        if (!active) return
        stage = mount()
        if (!stage) onFail?.()
      }).catch(() => {
        // The still picture stays when the scene cannot load.
        if (active) onFail?.()
      })
    }, { rootMargin: '400px 0px' })
    near.observe(ref.current)
    return () => {
      active = false
      near.disconnect()
      stage?.destroy()
    }
  }, deps)
}

export default function CatchStudy() {
  const canvas = useRef(null)
  const handle = useRef(null)
  const study = useRef(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState('predict')
  const [result, setResult] = useState(null)

  useStage(canvas, async () => {
    const { playCatch } = await import('./catch/play')
    return () => {
      study.current = playCatch(canvas.current, handle.current, {
        still: reduced,
        onReady: () => setLive(true),
        onLost: () => {
          setLive(false)
          setFailed(true)
        },
        onResult: setResult,
      })
      return study.current
    }
  }, [reduced], () => setFailed(true))

  function choose(next) {
    setMode(next)
    setResult(null)
    study.current.setPredicts(next === 'predict')
    study.current.throw()
  }

  return (
    <section className="catch-study" id="catch" aria-labelledby="catch-title" data-live={live || undefined}>
      <div className="wrap catch-spread">
        <div className="catch-copy">
          <h2 id="catch-title">Reaching for where the ball will be</h2>
          <p>
            This camera runs 80 milliseconds late, and the fingers need another
            130 to close. An arm that goes where it sees the ball gets there
            after the ball has gone.
          </p>
          <p>
            So it plays the scene forward. It imagines 28 ways the ball could
            bounce, drops the ones that turn out wrong and meets the ball where
            the rest agree.
          </p>
        </div>
        <div className="catch-controls">
          <fieldset disabled={!live}>
            <legend>How the arm decides</legend>
            {modes.map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="catch-mode" value={value} checked={mode === value} onChange={() => choose(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className="cover-link"
            disabled={!live}
            onClick={() => {
              setResult(null)
              study.current.throw()
            }}
          >
            Throw the ball
          </button>
          <p className="catch-result" role="status">
            {failed && 'The live version needs a graphics card.'}
            {live && !result && (reduced ? 'See one throw printed as a single exposure.' : 'Drag the ball to throw it yourself.')}
            {live && result && (result.grabs === 1
              ? `Caught on the first grab, ${result.seconds.toFixed(1)} seconds after the throw.`
              : `Caught after ${result.grabs} grabs and ${result.seconds.toFixed(1)} seconds.`)}
          </p>
          <noscript>
            <p>The live version needs JavaScript.</p>
          </noscript>
        </div>
        <p className="catch-note">
          A small simulation running in your browser, separate from our
          research models.{' '}
          <a href="/blog/sim-to-real-robot-grasping/">
            Why late cameras miss moving parts <ArrowUpRight size={14} />
          </a>
        </p>
      </div>
      <div className="catch-stage">
        <picture>
          <source media="(max-width: 900px)" srcSet="/art/ink/catch-tall.webp" />
          <img src="/art/ink/catch.webp" width="1440" height="900" loading="lazy"
            alt="A white-line engraving of a robot arm on a round turned tray. Its fingers hang open above an orange ball." />
        </picture>
        <canvas ref={canvas} aria-hidden="true" />
        <button ref={handle} type="button" className="catch-handle" tabIndex="-1" aria-hidden="true" />
      </div>
    </section>
  )
}
