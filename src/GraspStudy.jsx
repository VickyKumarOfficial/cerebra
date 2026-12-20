import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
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
  const [frame, setFrame] = useState(0)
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
      if (media.matches) {
        show(nearestPose(current.current).frame)
        resume.current = current.current
      }
    }
    const visibility = () => {
      if (document.hidden && manual.current) {
        resume.current = current.current
        stop()
      }
    }
    reduced.current = media.matches
    media.addEventListener('change', preference)
    document.addEventListener('visibilitychange', visibility)
    // The film is below Research. Keep its atlas off the opening network path.
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        preload.disconnect()
        const sheet = new Image()
        sheet.decoding = 'async'
        sheet.fetchPriority = 'low'
        sheet.onload = () => {
          if (mounted) setSheetImage(sheet)
        }
        sheet.src = atlas.src
        for (const pose of poses) {
          const still = new Image()
          still.src = pose.image
        }
      },
      { rootMargin: '400px' },
    )
    preload.observe(study.current)
    return () => {
      mounted = false
      preload.disconnect()
      animation.current?.kill()
      media.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  function show(value) {
    current.current = value
    setFrame(value)
  }

  useEffect(() => {
    if (!sheetImage) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    let gesture
    function update() {
      if (manual.current || media.matches || current.current === atlas.last)
        return
      if (!inView || document.hidden) {
        gesture?.pause()
        setPlaying(false)
        return
      }
      if (gesture) {
        if (gesture.progress() < 1) {
          gesture.resume()
          setPlaying(true)
        }
        return
      }
      const dial = { frame: current.current }
      setPlaying(true)
      gesture = gsap.to(dial, {
        frame: atlas.last,
        duration: 2.6,
        ease: 'sine.inOut',
        onUpdate: () => show(dial.frame),
        onComplete: () => setPlaying(false),
      })
      animation.current = gesture
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting
        update()
      },
      { threshold: 0.4 },
    )
    function preferenceChanged() {
      gesture?.kill()
      gesture = null
      update()
    }
    observer.observe(study.current)
    media.addEventListener('change', preferenceChanged)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', preferenceChanged)
      document.removeEventListener('visibilitychange', update)
      gesture?.kill()
    }
  }, [sheetImage])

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
      manual.current = true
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
    <figure ref={study} className="grasp-player" aria-labelledby="film-label">
      <figcaption id="film-label">Shadow Dexterous Hand</figcaption>
      <div className="film-gate">
        <div className="film-negative" role="img" aria-label={pose.description}>
          <img
            className="study-hand"
            style={{ visibility: intermediate ? 'hidden' : 'visible' }}
            src={pose.image}
            alt=""
            width="1480"
            height="1000"
            loading="lazy"
          />
          {intermediate && <MotionFrame sheet={sheetImage} frame={frame} />}
        </div>
      </div>
      <div className="film-console">
        <div className="film-transport">
          <button
            type="button"
            className="play-button"
            onClick={play}
            aria-label={playing ? 'Pause study' : 'Play study'}
          >
            {playing ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" />
            )}
          </button>
          <div className="film-track">
            <label className="sr-only" htmlFor="study-frame">
              Grasp sequence
            </label>
            <input
              id="study-frame"
              type="range"
              min="0"
              max={atlas.last}
              step="1"
              value={Math.round(frame)}
              style={{ '--played': (frame / atlas.last) * 100 + '%' }}
              aria-valuetext={
                pose.name + ', frame ' + (Math.round(frame) + 1) + ' of 20'
              }
              onChange={(e) => {
                manual.current = true
                stop()
                resume.current = Number(e.target.value)
                show(resume.current)
              }}
            />
          </div>
          <span className="frame-counter" aria-hidden="true">
            {String(Math.round(frame) + 1).padStart(2, '0')} <span>/ 20</span>
          </span>
        </div>
        <div className="pose-choices" role="group" aria-label="Grasp poses">
          {poses.map((p) => (
            <button
              type="button"
              key={p.frame}
              aria-pressed={pose === p}
              onClick={() => {
                resume.current = p.frame
                move(current.current, p.frame, 540)
              }}
            >
              <img src={p.image} alt="" width="56" height="38" loading="lazy" />
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </figure>
  )
}
