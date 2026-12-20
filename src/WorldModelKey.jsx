import React, { useEffect, useState } from 'react'

const cues = [
  { label: 'Camera view', at: 0 },
  { label: 'Gripper position', at: 1.25 },
  { label: 'Shared scene', at: 2.75 },
]

export default function WorldModelKey({ player, showingFilm = false }) {
  const [cue, setCue] = useState(0)
  useEffect(() => {
    if (!showingFilm) return
    const video = player.current
    function showAt(time) {
      setCue(cues.findLastIndex((item) => time >= item.at))
    }
    const readTime = () => showAt(video.currentTime)
    readTime()
    if (video.requestVideoFrameCallback) {
      let request
      function onFrame(_, frame) {
        showAt(frame.mediaTime)
        request = video.requestVideoFrameCallback(onFrame)
      }
      request = video.requestVideoFrameCallback(onFrame)
      return () => video.cancelVideoFrameCallback(request)
    }
    video.addEventListener('timeupdate', readTime)
    video.addEventListener('seeked', readTime)
    return () => {
      video.removeEventListener('timeupdate', readTime)
      video.removeEventListener('seeked', readTime)
    }
  }, [player, showingFilm])
  const current = showingFilm ? cue : cues.length - 1
  return (
    <span className="world-key" aria-hidden="true">
      <span className="world-instruction">Instruction</span>
      <span className="world-command">“Lift the cup.”</span>
      <span className="world-cues">
        {cues.map((item, i) => (
          <span
            key={item.label}
            className={i === current ? 'current-cue' : undefined}
          >
            {item.label}
          </span>
        ))}
      </span>
    </span>
  )
}
