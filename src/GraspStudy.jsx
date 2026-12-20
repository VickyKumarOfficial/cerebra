import React, { useEffect, useRef, useState } from 'react'

const fps = 24
const poses = [
  {
    name: 'Reach',
    key: 0,
    still: '/art/grasp-reach.webp',
    description: 'An open robotic hand approaches a sphere resting on a table.',
  },
  {
    name: 'Contact',
    key: 67,
    still: '/art/grasp-contact.webp',
    description: 'The fingers and opposing thumb close around the sphere.',
  },
  {
    name: 'Action',
    key: 111,
    still: '/art/grasp-action.webp',
    description:
      'The wrist turns palm-up with the sphere held in the full hand.',
  },
]

function movementAt(time) {
  const frame = Math.floor(time * fps + 0.001)
  // The palm touches at 50, the sphere lifts at 68, and the hand separates at 154.
  if (frame < 50 || frame >= 154) return 0
  if (frame < 68) return 1
  return 2
}

export default function GraspStudy({ selection, studyRef, visible, reduced }) {
  const player = useRef(null)
  const heldMovement = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [movement, setMovement] = useState(0)

  useEffect(() => {
    const video = player.current
    if (reduced || !visible || failed) {
      video.pause()
      return
    }

    if (!video.getAttribute('src')) video.src = '/art/grasp-cycle.mp4'
    let active = true
    let callback
    const play = () => {
      video.play().catch((error) => {
        if (active && error.name !== 'AbortError') setBlocked(true)
      })
    }

    if (!ready) {
      play()
      return () => {
        active = false
        video.pause()
      }
    }

    let previous = video.currentTime
    const stage = heldMovement.current ?? movementAt(previous)
    setMovement(stage)
    if (selection?.index === stage) {
      video.pause()
      heldMovement.current = stage
      return
    }
    heldMovement.current = null

    // Distance around the forward loop, including a set-down and release
    // when the requested pose belongs to the next grasp.
    const duration = video.duration
    let remaining = selection
      ? (poses[selection.index].key / fps - previous + duration) % duration
      : Infinity
    video.playbackRate = selection ? Math.max(1, remaining / 2.75) : 1

    function update(time) {
      if (!active) return
      let elapsed = time - previous
      if (elapsed < -duration / 2) elapsed += duration
      // The first presented frame can precede currentTime by a few milliseconds.
      if (elapsed < 0) return
      previous = time
      remaining -= elapsed
      if (selection && remaining <= 1.05 / fps) {
        video.pause()
        // A callback can arrive after the next frame was queued. Land inside
        // the requested exposure, including frame zero on a forward wrap.
        video.currentTime = (poses[selection.index].key + 0.1) / fps
        video.playbackRate = 1
        heldMovement.current = selection.index
        setMovement(selection.index)
      } else {
        if (selection && remaining < 0.18) video.playbackRate = 1
        setMovement(movementAt(time))
      }
    }

    const tracksPresentedFrames = Boolean(video.requestVideoFrameCallback)
    function schedule() {
      callback = tracksPresentedFrames
        ? video.requestVideoFrameCallback((_, frame) => tick(frame.mediaTime))
        : requestAnimationFrame(() => tick(video.currentTime))
    }
    function tick(time) {
      update(time)
      if (active && !video.paused) schedule()
    }
    play()
    schedule()
    return () => {
      active = false
      if (tracksPresentedFrames) video.cancelVideoFrameCallback(callback)
      else cancelAnimationFrame(callback)
      video.pause()
    }
  }, [selection, reduced, visible, ready, failed])

  const showingFilm = ready && !failed && !blocked && !reduced
  const pose = poses[showingFilm ? movement : (selection?.index ?? 0)]
  return (
    <figure
      ref={studyRef}
      className="grasp-player"
      aria-labelledby="film-label"
    >
      <div className="pose-label" id="film-label">
        {poses.map((label) => (
          <span key={label.name} aria-hidden={label !== pose}>
            {label.name}
          </span>
        ))}
      </div>
      <div className="film-gate" role="img" aria-label={pose.description}>
        <img
          className="study-hand"
          src={showingFilm ? poses[0].still : pose.still}
          alt=""
          width="864"
          height="576"
          loading="lazy"
        />
        <video
          ref={player}
          className={showingFilm ? 'study-film is-visible' : 'study-film'}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="none"
          aria-hidden="true"
          onLoadedData={() => setReady(true)}
          onPlaying={() => setBlocked(false)}
          onError={() => setFailed(true)}
        />
      </div>
    </figure>
  )
}
