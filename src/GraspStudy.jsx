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
const reels = [
  { src: '/art/study-motion.webp', columns: 10, rows: 6, start: 0 },
  { src: '/art/study-release.webp', columns: 8, rows: 5, start: 58 },
]
const cycleLength = 96
const fps = 25

function movementAt(frame) {
  if (frame < 14 || frame >= 70) return 0
  if (frame < 42) return 1
  return 2
}

function MotionFrame({ sheet, reel, frame }) {
  const surface = useRef(null)
  const width = sheet.width / reel.columns
  const height = sheet.height / reel.rows
  useLayoutEffect(() => {
    const context = surface.current.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, width, height)
    const tile = frame - reel.start
    context.drawImage(
      sheet,
      (tile % reel.columns) * width,
      Math.floor(tile / reel.columns) * height,
      width,
      height,
      0,
      0,
      width,
      height,
    )
  }, [sheet, reel, frame, width, height])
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
  const [sheets, setSheets] = useState(null)
  const dial = useRef({ frame: 0 })
  const filmTime = useRef(0)

  useEffect(() => {
    if (reduced || sheets) return
    let mounted = true
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        preload.disconnect()
        const loading = reels.map(async (reel) => {
          const image = new Image()
          image.decoding = 'async'
          image.src = reel.src
          await image.decode()
          // Prepare the decoded pixels before the first trip around the loop.
          return window.createImageBitmap
            ? createImageBitmap(image).catch(() => image)
            : image
        })
        Promise.all(loading)
          .then((images) => {
            if (mounted) setSheets(images)
            else images.forEach((image) => image.close?.())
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
  }, [reduced, sheets, studyRef])

  useEffect(() => () => sheets?.forEach((image) => image.close?.()), [sheets])

  useLayoutEffect(() => {
    const value = dial.current
    const draw = () => setFrame(Math.round(value.frame) % cycleLength)
    if (!selection) {
      if (!visible || reduced || !sheets) return
      const film = gsap.fromTo(
        value,
        { frame: 0 },
        {
          frame: cycleLength,
          duration: cycleLength / fps,
          ease: 'none',
          paused: true,
          repeat: -1,
          onUpdate: draw,
        },
      )
      film.play(filmTime.current)
      return () => {
        filmTime.current = film.time()
        film.kill()
      }
    }

    const target = poses[selection.index].frame
    const current = value.frame % cycleLength
    const displayed = Math.round(current) % cycleLength
    if (reduced || !visible || !sheets) {
      value.frame = target
      draw()
      return
    }
    if (movementAt(displayed) === selection.index) return
    const distance = (target - current + cycleLength) % cycleLength
    const tween = gsap.to(value, {
      frame: value.frame + distance,
      duration: Math.min(1.35, Math.max(0.28, distance / 35)),
      ease: 'sine.inOut',
      onUpdate: draw,
    })
    return () => tween.kill()
  }, [selection, reduced, visible, sheets])

  const reelIndex = frame < reels[1].start ? 0 : 1
  const heldOnStill = selection && poses[selection.index].frame === frame
  const moving = sheets && !reduced && visible && !heldOnStill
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
          {moving && (
            <MotionFrame
              sheet={sheets[reelIndex]}
              reel={reels[reelIndex]}
              frame={frame}
            />
          )}
        </div>
      </div>
    </figure>
  )
}
