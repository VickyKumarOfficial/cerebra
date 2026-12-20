import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
    frame: 27,
    image: '/art/study-contact.webp',
    description: 'The fingertips of a titanium robotic hand meet the sphere.',
  },
  {
    name: 'Hold',
    frame: 57,
    image: '/art/study-hold.webp',
    description: 'The robotic hand holds the sphere between its fingers.',
  },
]
const atlas = { src: '/art/study-motion.webp', columns: 10, rows: 6 }
const lastFrame = poses[2].frame
const cycleLength = lastFrame + 14

function movementAt(frame) {
  if (frame < 14 || frame >= lastFrame + 7) return 0
  if (frame < 42) return 1
  return 2
}

function MotionFrame({ sheet, frame }) {
  const surface = useRef(null)
  const width = sheet.naturalWidth / atlas.columns
  const height = sheet.naturalHeight / atlas.rows
  useLayoutEffect(() => {
    const context = surface.current.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, width, height)
    function drawTile(index) {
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
    if (frame <= lastFrame) {
      drawTile(frame)
      return
    }
    // Dissolve from Hold into the next Reach at the end of the film.
    const blend = (frame - lastFrame) / (cycleLength - lastFrame)
    context.save()
    context.globalAlpha = 1 - blend
    drawTile(lastFrame)
    context.globalCompositeOperation = 'lighter'
    context.globalAlpha = blend
    drawTile(0)
    context.restore()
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

export default function GraspStudy({ selection, studyRef, visible, reduced }) {
  const [frame, setFrame] = useState(0)
  const pose = poses[movementAt(frame)]
  const [sheet, setSheet] = useState(null)
  const dial = useRef({ frame: 0 })
  const filmTime = useRef(0)

  useEffect(() => {
    if (reduced || sheet) return
    let mounted = true
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        preload.disconnect()
        const image = new Image()
        image.decoding = 'async'
        image.fetchPriority = 'low'
        image.src = atlas.src
        image
          .decode()
          .then(() => {
            if (mounted) setSheet(image)
          })
          .catch(() => {
            // The registered full-size still for each tab also works without the atlas.
          })
      },
      { rootMargin: '350px' },
    )
    preload.observe(studyRef.current)
    return () => {
      mounted = false
      preload.disconnect()
    }
  }, [reduced, sheet, studyRef])

  useLayoutEffect(() => {
    const value = dial.current
    const draw = () => setFrame(Math.round(value.frame) % cycleLength)
    if (!selection) {
      if (!visible || reduced) return
      const film = gsap.timeline({
        paused: true,
        repeat: -1,
        defaults: { ease: 'sine.inOut' },
        onUpdate: draw,
      })
      film
        .set(value, { frame: 0 }, 0)
        .to(value, { frame: poses[1].frame, duration: 1.55 }, 0.22)
        .to(value, { frame: lastFrame, duration: 1.6 }, 2.05)
        .to(value, { frame: cycleLength, duration: 0.5 }, 4.3)
      film.play(filmTime.current)
      return () => {
        filmTime.current = film.time()
        film.kill()
      }
    }

    const target = poses[selection.index].frame
    const current = value.frame % cycleLength
    const displayed = Math.round(current) % cycleLength
    if (reduced || !visible || !sheet) {
      value.frame = target
      draw()
      return
    }
    if (movementAt(displayed) === selection.index) {
      // Keep the current movement still. A mid-dissolve holds its clean key pose.
      if (displayed > lastFrame) {
        value.frame = target
        draw()
      }
      return
    }
    const distance = (target - current + cycleLength) % cycleLength
    const tween = gsap.to(value, {
      frame: value.frame + distance,
      duration: Math.min(1.35, Math.max(0.28, distance / 35)),
      ease: 'sine.inOut',
      onUpdate: draw,
    })
    return () => tween.kill()
  }, [selection, reduced, visible, sheet])

  const moving = sheet && !reduced && visible && frame !== pose.frame
  return (
    <figure
      ref={studyRef}
      className="grasp-player"
      aria-labelledby="film-label"
    >
      <figcaption id="film-label">
        {poses.map((label) => (
          <span key={label.name} aria-hidden={label !== pose}>
            {label.name}
          </span>
        ))}
      </figcaption>
      <div className="film-gate">
        <div className="film-negative" role="img" aria-label={pose.description}>
          <img
            className="study-hand"
            style={{ visibility: moving ? 'hidden' : 'visible' }}
            src={pose.image}
            alt=""
            width="1480"
            height="1000"
            loading="lazy"
          />
          {moving && <MotionFrame sheet={sheet} frame={frame} />}
        </div>
      </div>
    </figure>
  )
}
