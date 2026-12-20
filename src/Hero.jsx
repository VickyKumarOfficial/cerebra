import React, { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react'
import { gsap } from './motion'

const base = '/art/study-contact'
const mobile = '/art/small/study-contact'
const passes = [
  { layer: '.infill-hand', duration: 1.35, at: 0.85 },
  { layer: '.solid-hand', duration: 1.65, at: 2.68 },
]

export default function Hero() {
  const art = useRef(null)
  const stage = useRef(null)
  const [view, setView] = useState('solid')
  const [selection, setSelection] = useState({ material: null })
  const [failed, setFailed] = useState(false)

  useLayoutEffect(() => {
    const layer = stage.current
    const motion = '/assets/motion/motion.js'
    const moments = '/assets/moments/moments.js'
    import(/* @vite-ignore */ motion).then(({ refresh }) => refresh())
    const mounted = import(/* @vite-ignore */ moments).then(({ mount }) =>
      mount(layer),
    )
    return () => {
      mounted.then((effect) => effect?.destroy())
    }
  }, [])

  useLayoutEffect(() => {
    const plate = art.current
    if (selection.material) {
      plate.dataset.material = selection.material
      setView(selection.material)
      return
    }
    plate.dataset.material = 'points'
    const layers = Array.from(plate.querySelectorAll('img'))
    const light = plate.querySelector('.scan-light')
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let sequence
    let disposed = false
    let visible = false
    let loaded = false
    let started = false
    let fallback

    function settle(material = 'solid') {
      sequence?.kill()
      sequence = null
      gsap.set(layers[2], { clearProps: 'transform' })
      plate.dataset.material = material
      setView(material)
    }

    function begin() {
      if (!loaded || media.matches || document.hidden || !visible || started)
        return
      started = true
      setView('points')
      gsap.set([layers[1], layers[2], light], { '--edge': '-22%' })
      const timeline = gsap.timeline({
        onStart: () => {
          plate.dataset.material = 'revealing'
        },
      })
      sequence = timeline
      for (const pass of passes) {
        // Both edges use the same slope. The filled material stays after the light passes.
        timeline.fromTo(
          [plate.querySelector(pass.layer), light],
          { '--edge': '-22%' },
          {
            '--edge': '123%',
            duration: pass.duration,
            ease: 'sine.inOut',
            immediateRender: false,
            onComplete: () =>
              setView(pass.layer === '.solid-hand' ? 'solid' : 'infill'),
          },
          pass.at,
        )
      }
      timeline
        .set(plate, { attr: { 'data-material': 'solid' } })
        .to(layers[2], { scale: 1.01, duration: 0.9, ease: 'sine.inOut' })
    }

    function preference() {
      if (fallback) return
      if (media.matches) {
        settle()
      } else {
        started = false
        plate.dataset.material = 'points'
        begin()
      }
    }
    function visibility() {
      if (document.hidden) sequence?.pause()
      else if (visible) {
        sequence?.resume()
        begin()
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) visibility()
        else sequence?.pause()
      },
      { threshold: 0.18 },
    )
    observer.observe(plate)
    media.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibility)
    Promise.allSettled(layers.map((image) => image.decode())).then(
      (results) => {
        if (disposed) return
        if (results.some((result) => result.status === 'rejected')) {
          setFailed(true)
          if (layers[2].naturalWidth) fallback = 'solid'
          else if (layers[1].naturalWidth) fallback = 'infill'
          else fallback = 'points-only'
          settle(fallback)
          return
        }
        loaded = true
        if (media.matches) settle()
        else begin()
      },
    )
    return () => {
      disposed = true
      observer.disconnect()
      sequence?.kill()
      gsap.set(layers[2], { clearProps: 'transform' })
      sequence = null
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [selection])

  return (
    <section
      className="study hero exposure"
      data-enter=""
      aria-labelledby="hero-title"
    >
      <div
        className="stage-light layer"
        ref={stage}
        data-moment="cursor-spotlight"
        data-moment-opts='{"rest":[0.62,0.6],"radius":380}'
        aria-hidden="true"
      />
      <div className="hand-assembly layer">
        <div
          className="hand-negative"
          ref={art}
          data-material="points"
          role="img"
          aria-label="A robotic hand reaches around a vermilion sphere."
        >
          <img
            className="hero-hand point-hand"
            src={base + '-points.webp'}
            srcSet={
              mobile + '-points.webp 740w, ' + base + '-points.webp 1480w'
            }
            sizes="(max-width: 900px) 106vw, 64vw"
            alt=""
            width="1480"
            height="1000"
            fetchPriority="high"
          />
          <img
            className="hero-hand infill-hand"
            src={base + '-infill.webp'}
            srcSet={
              mobile + '-infill.webp 740w, ' + base + '-infill.webp 1480w'
            }
            sizes="(max-width: 900px) 106vw, 64vw"
            alt=""
            width="1480"
            height="1000"
          />
          <img
            className="hero-hand solid-hand"
            src={base + '.webp'}
            srcSet={mobile + '.webp 740w, ' + base + '.webp 1480w'}
            sizes="(max-width: 900px) 106vw, 64vw"
            alt=""
            width="1480"
            height="1000"
          />
          <div className="scan-light" aria-hidden="true">
            <i />
          </div>
        </div>
      </div>
      <div className="wrap studio">
        <div className="hero-text cover-copy">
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
        <div className="studio-tools">
          <a className="cover-inspect" href="#research">
            <ArrowDown size={16} /> Research
          </a>
          {!failed && (
            <div role="group" className="materials" aria-label="Hand rendering">
              {['points', 'infill', 'solid'].map((material) => (
                <button
                  key={material}
                  type="button"
                  aria-pressed={view === material}
                  onClick={() => setSelection({ material })}
                >
                  {material}
                </button>
              ))}
              <button
                type="button"
                className="replay"
                aria-label="Replay hand animation"
                onClick={() => setSelection({ material: null })}
              >
                <RotateCcw size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
