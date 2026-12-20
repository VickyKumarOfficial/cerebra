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

function MotionFrame({ sheet, frame }) {
  const surface = useRef(null)
  const width = sheet.naturalWidth / atlas.columns
  const height = sheet.naturalHeight / atlas.rows
  useLayoutEffect(() => {
    const context = surface.current.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, width, height)
    // Every exposure is an actual pose. Use one tile to keep fingertip edges sharp.
    context.drawImage(
      sheet,
      (frame % atlas.columns) * width,
      Math.floor(frame / atlas.columns) * height,
      width,
      height,
      0,
      0,
      width,
      height,
    )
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

export default function GraspStudy({ stage, studyRef, visible, reduced }) {
  const pose = poses[stage]
  const [frame, setFrame] = useState(pose.frame)
  const [sheet, setSheet] = useState(null)
  const dial = useRef({ frame: pose.frame })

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
    if (
      reduced ||
      !visible ||
      !sheet ||
      Math.round(value.frame) === pose.frame
    ) {
      value.frame = pose.frame
      setFrame(pose.frame)
      return
    }
    const tween = gsap.to(value, {
      frame: pose.frame,
      duration: 1.08,
      ease: 'sine.inOut',
      onUpdate: () => setFrame(Math.round(value.frame)),
    })
    return () => {
      tween.kill()
    }
  }, [pose, reduced, visible, sheet])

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
