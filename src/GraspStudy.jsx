import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { gsap } from './motion'

const poses = [
  {
    name: 'Reach',
    frame: 0,
    image: '/art/study-reach.webp',
    description: 'An open robotic hand approaches a vermilion sphere.',
  },
  {
    name: 'Contact',
    frame: 9,
    image: '/art/study-contact.webp',
    description: 'The fingertips of a titanium robotic hand meet the sphere.',
  },
  {
    name: 'Hold',
    frame: 19,
    image: '/art/study-hold.webp',
    description: 'The robotic hand holds the sphere between its fingers.',
  },
]
const atlas = { src: '/art/study-motion.webp', columns: 10, rows: 2, last: 19 }

function nearestPose(frame) {
  return poses.reduce((nearest, pose) =>
    Math.abs(pose.frame - frame) < Math.abs(nearest.frame - frame)
      ? pose
      : nearest,
  )
}

function MotionFrame({ sheet, frame }) {
  const surface = useRef(null)
  const width = sheet.naturalWidth / atlas.columns
  const height = sheet.naturalHeight / atlas.rows
  useLayoutEffect(() => {
    const context = surface.current.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, width, height)
    const first = Math.floor(frame)
    const fraction = frame - first
    // Blend adjacent registered exposures in premultiplied alpha.
    context.globalCompositeOperation = 'lighter'
    for (const [index, weight] of [
      [first, 1 - fraction],
      [first + 1, fraction],
    ]) {
      if (weight === 0 || index > atlas.last) continue
      context.globalAlpha = weight
      context.drawImage(
        sheet,
        (index % atlas.columns) * width,
        Math.floor(index / atlas.columns) * height,
        width,
        height,
        0,
        0,
        width,
        height,
      )
    }
    context.globalAlpha = 1
  }, [sheet, frame, width, height])
  return (
    <canvas
      ref={surface}
      width={width}
      height={height}
      className="motion-frame"
      aria-hidden="true"
    />
  )
}

export default function GraspStudy() {
  const [openWithReach] = useState(
    () =>
      !location.hash &&
      !history.state?.researchEntry &&
      window.scrollY < 12 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [frame, setFrame] = useState(
    openWithReach ? poses[0].frame : poses[1].frame,
  )
  const [playing, setPlaying] = useState(false)
  const [sheetImage, setSheetImage] = useState(null)
  const resume = useRef(null)
  const current = useRef(frame)
  const animation = useRef(null)
  const study = useRef(null)
  const manual = useRef(false)
  const reduced = useRef(false)
  const pose = nearestPose(frame)

  function stop() {
    animation.current?.kill()
    setPlaying(false)
  }

  useEffect(() => {
    let mounted = true
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => {
      reduced.current = media.matches
      stop()
      if (media.matches) show(nearestPose(current.current).frame)
    }
    const visibility = () => {
      if (document.hidden) {
        resume.current = current.current
        stop()
      }
    }
    reduced.current = media.matches
    media.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibility)
    const sheet = new Image()
    sheet.decoding = 'async'
    sheet.fetchPriority = 'low'
    sheet.onload = () => {
      if (mounted) setSheetImage(sheet)
    }
    sheet.onerror = () => {
      if (mounted && !manual.current) show(poses[1].frame)
    }
    sheet.src = atlas.src
    for (const still of poses) {
      const preload = new Image()
      preload.src = still.image
    }
    return () => {
      mounted = false
      animation.current?.kill()
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  function show(value) {
    current.current = value
    setFrame(value)
  }

  useLayoutEffect(() => {
    const media = gsap.matchMedia(study.current)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.cover-copy h1 > *', {
        y: 14,
        opacity: 0.72,
        stagger: 0.065,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    })
    return () => media.revert()
  }, [])

  useEffect(() => {
    if (!sheetImage) return
    const media = gsap.matchMedia(study.current)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const dial = { frame: poses[1].frame }
      let opening
      if (
        openWithReach &&
        !manual.current &&
        !document.hidden &&
        window.scrollY < 12
      ) {
        const approach = { frame: poses[0].frame }
        opening = gsap.to(approach, {
          frame: poses[1].frame,
          duration: 1.12,
          ease: 'sine.inOut',
          onUpdate: () => {
            if (!manual.current && !document.hidden) show(approach.frame)
          },
        })
      }
      gsap.to(dial, {
        frame: atlas.last,
        ease: 'none',
        scrollTrigger: {
          trigger: study.current,
          start: 'top top',
          end: 'bottom 34%',
          scrub: 0.3,
        },
        onUpdate: () => {
          if (
            manual.current ||
            document.hidden ||
            (opening && dial.frame === poses[1].frame && opening.progress() < 1)
          )
            return
          opening?.kill()
          show(dial.frame)
        },
      })
    })
    return () => media.revert()
  }, [sheetImage, openWithReach])

  function move(from, to, duration, playback = false) {
    manual.current = true
    stop()
    if (!playback && (reduced.current || !sheetImage || from === to)) {
      show(to)
      return
    }
    const dial = { frame: from }
    setPlaying(playback)
    animation.current = gsap.to(dial, {
      frame: to,
      duration: duration / 1000,
      ease: playback ? 'none' : 'power2.inOut',
      onUpdate: () =>
        show(reduced.current ? nearestPose(dial.frame).frame : dial.frame),
      onComplete: () => {
        show(to)
        setPlaying(false)
      },
    })
  }

  function play() {
    if (playing) {
      resume.current = current.current
      stop()
      return
    }
    const start =
      resume.current === null || resume.current >= atlas.last
        ? 0
        : resume.current
    resume.current = null
    show(start)
    move(start, atlas.last, Math.max(220, (atlas.last - start) * 109), true)
  }

  const intermediate = sheetImage && frame !== pose.frame
  return (
    <section ref={study} className="study" aria-labelledby="hero-title">
      <div className="exposure">
        <div className="stage-light" aria-hidden="true"></div>
        <div className="hand-assembly">
          <div
            className="hand-negative"
            role="img"
            aria-label={pose.description}
          >
            <img
              className="study-hand"
              style={{ visibility: intermediate ? 'hidden' : 'visible' }}
              src={pose.image}
              alt=""
              fetchPriority="high"
            />
            {intermediate && <MotionFrame sheet={sheetImage} frame={frame} />}
          </div>
        </div>
        <div className="wrap cover-copy">
          <h1 id="hero-title">
            <span>Anatomy</span>
            <em>of a grasp.</em>
          </h1>
          <p>
            We build embodied AI that learns from sight, touch, and movement.
          </p>
          <a className="cover-link" href="#research">
            Explore research <ArrowDownRight size={17} />
          </a>
        </div>
      </div>
      <div className="study-desk">
        <div className="wrap study-controls">
          <div className="study-credit">
            <span>Shadow Hand</span>
            <a href="?research=robot-manipulation#grasp-viewer">
              Inspect the model <ArrowUpRight size={12} />
            </a>
          </div>
          <div className="pose-choices" role="group" aria-label="Grasp poses">
            {poses.map((p, i) => (
              <button
                type="button"
                key={p.frame}
                aria-pressed={pose === p}
                onClick={() => {
                  resume.current = p.frame
                  move(current.current, p.frame, 540)
                }}
              >
                <span className="film-still">
                  <img src={p.image} alt="" />
                </span>
                <span>
                  <small>0{i + 1}</small>
                  {p.name}
                </span>
              </button>
            ))}
          </div>
          <div className="transport">
            <button
              type="button"
              onClick={play}
              aria-label={playing ? 'Pause study' : 'Play study'}
              title={playing ? 'Pause study' : 'Play study'}
            >
              {playing ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
            </button>
            <div className="scrubber">
              <label htmlFor="study-frame">Grasp sequence</label>
              <input
                id="study-frame"
                type="range"
                min="0"
                max={atlas.last}
                step="1"
                value={Math.round(frame)}
                aria-valuetext={
                  pose.name +
                  ', frame ' +
                  (Math.round(frame) + 1) +
                  ' of ' +
                  (atlas.last + 1)
                }
                onChange={(e) => {
                  manual.current = true
                  stop()
                  resume.current = Number(e.target.value)
                  show(resume.current)
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
