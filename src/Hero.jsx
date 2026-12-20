import React, { useLayoutEffect, useRef } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { gsap } from './motion'

const base = '/art/study-contact'
const passes = [
  { layer: '.infill-hand', duration: 1.35, at: 0.85 },
  { layer: '.solid-hand', duration: 1.65, at: 2.68 },
]

export default function Hero() {
  const art = useRef(null)

  useLayoutEffect(() => {
    const plate = art.current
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
    }

    function begin() {
      if (!loaded || media.matches || document.hidden || !visible || started)
        return
      started = true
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
      sequence = null
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  return (
    <section className="study" aria-labelledby="hero-title">
      <div className="exposure">
        <div className="stage-light" aria-hidden="true" />
        <div className="hand-assembly">
          <div
            className="hand-negative"
            ref={art}
            data-material="points"
            role="img"
            aria-label="A point cloud resolves into the metal joints and fingertips of a Shadow Hand around a vermilion sphere."
          >
            <img
              className="hero-hand point-hand"
              src={base + '-points.webp'}
              alt=""
              width="1480"
              height="1000"
              fetchPriority="high"
            />
            <img
              className="hero-hand infill-hand"
              src={base + '-infill.webp'}
              alt=""
              width="1480"
              height="1000"
            />
            <img
              className="hero-hand solid-hand"
              src={base + '.webp'}
              alt=""
              width="1480"
              height="1000"
            />
            <div className="scan-light" aria-hidden="true">
              <i />
            </div>
          </div>
        </div>
        <div className="wrap cover-copy">
          <p className="cover-subject">Embodied AI research</p>
          <h1 id="hero-title">
            <span>Anatomy</span>
            <em>of a grasp.</em>
          </h1>
          <p className="cover-deck">
            We build AI that learns from sight, touch, and movement.
          </p>
          <div className="cover-actions">
            <a className="cover-link" href="#research">
              Explore research <ArrowDownRight size={16} />
            </a>
            <a
              className="cover-inspect"
              href="?research=robot-manipulation#grasp-viewer"
            >
              Inspect the hand <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
