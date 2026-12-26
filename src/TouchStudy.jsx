import React, { useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import './touch.css'

const RADIUS = 55
const markers = Array.from({ length: 169 }, (_, i) => [(i % 13) * 15 + 14, Math.floor(i / 13) * 15 + 14])

// Where a printed marker moves when the marble presses in and rolls sideways. The skin spreads
// away from the middle of the patch. It sticks there and slips towards the rim. Illustrative only.
function displaced([x, y], half, depth, roll) {
  const dx = x - (104 + roll * 0.42)
  const dy = y - 104
  const patch = half * 1.12
  const out = Math.hypot(dx, dy) / (patch || 1)
  const press = (depth / 28) * out * Math.exp(-out * out * 0.8) * 0.62
  const stick = half ? Math.exp(-Math.pow(out, 4) * 0.5) : 0
  return [x + dx * press + roll * 0.24 * stick, y + dy * press]
}

// Cross-section of a circular marble in a compliant pad. The highlighted
// arc is the portion below the resting surface, not measured sensor data.
export function ContactDiagram() {
  const [press, setPress] = useState(55)
  const [roll, setRoll] = useState(0)
  const dragging = useRef(null)
  const depth = 28 * press / 100
  const half = Math.sqrt(depth * (2 * RADIUS - depth))
  const x = 180 + roll * 0.9
  const contact = `M${x - half} 131 a${RADIUS} ${RADIUS} 0 0 0 ${half * 2} 0`
  const clamp = (n, low, high) => Math.round(Math.min(high, Math.max(low, n)))
  function drag(event) {
    const from = dragging.current
    if (!from) return
    const scale = 360 / event.currentTarget.getBoundingClientRect().width
    setRoll(clamp(from.roll + ((event.clientX - from.x) * scale) / 0.9, -60, 60))
    if (event.pointerType !== 'touch') setPress(clamp(from.press + ((event.clientY - from.y) * scale) / 0.28, 0, 100))
  }
  return (
    <figure className="contact-drawing">
      <div className="contact-views">
        <svg
          className="contact-side"
          viewBox="0 0 360 208"
          role="img"
          aria-label="A marble presses into a soft pad. The orange arc shows where the two surfaces touch."
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            dragging.current = { x: event.clientX, y: event.clientY, press, roll }
          }}
          onPointerMove={drag}
          onPointerUp={() => (dragging.current = null)}
          onPointerCancel={() => (dragging.current = null)}
        >
          <defs>
            <pattern id="slice" patternUnits="userSpaceOnUse" width="5" height="5">
              <path d="M0 5 5 0" stroke="currentColor" strokeWidth=".6" />
            </pattern>
            <pattern id="stipple" patternUnits="userSpaceOnUse" width="4" height="4">
              <circle cx="1" cy="1" r=".7" fill="currentColor" />
              <circle cx="3" cy="3" r=".7" fill="currentColor" />
            </pattern>
          </defs>
          <g stroke="currentColor" fill="none">
            <path d="M16 131H344V189H16Z" fill="url(#slice)" />
            <path d="M16 189H344V195H16Z" fill="currentColor" />
            <path d="M5 131H355" strokeDasharray="5 4" />
            <g transform={`translate(${x} ${76 + depth}) rotate(${(roll * 0.9 * 180) / (Math.PI * RADIUS)})`}>
              <circle r={RADIUS} fill="var(--color-paper)" strokeWidth="1.5" />
              <path d="M-48 26A55 55 0 0 0 36 -41C58 12 0 55 -48 26" fill="url(#stipple)" stroke="none" />
              <ellipse rx="14" ry="8" transform="translate(-22 -26) rotate(-38)" fill="#ff7442" stroke="none" />
              <path d="M-44 -14Q-36 -38 -9 -45M-5 0H5M0 -5V5" />
            </g>
            <path d={contact} stroke="#e14a12" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
        <svg
          className="contact-camera"
          viewBox="0 0 208 208"
          role="img"
          aria-label="The view from inside the fingertip. Dots printed on the skin spread and shift where the marble touches."
        >
          <defs>
            <radialGradient id="imprint">
              <stop offset="0" stopColor="#ff6a35" />
              <stop offset=".7" stopColor="#d8431a" />
              <stop offset="1" stopColor="#7c2409" />
            </radialGradient>
          </defs>
          <rect width="208" height="208" rx="26" fill="#121211" />
          {half > 0 && <circle cx={104 + roll * 0.42} cy="104" r={half * 1.12} fill="url(#imprint)" />}
          <g stroke="#f3eedd" strokeWidth="1.3" strokeLinecap="round">
            {markers.map((at) => {
              const [mx, my] = displaced(at, half, depth, roll)
              return <path key={at.join()} d={`M${at[0]} ${at[1]}L${mx.toFixed(2)} ${my.toFixed(2)}`} />
            })}
          </g>
          <g fill="#f3eedd">
            {markers.map((at) => {
              const [mx, my] = displaced(at, half, depth, roll)
              return <circle key={at.join()} cx={mx.toFixed(2)} cy={my.toFixed(2)} r="2.1" />
            })}
          </g>
        </svg>
      </div>
      <div className="contact-sliders">
        <label>
          Light touch
          <input
            type="range"
            min="0"
            max="100"
            value={press}
            onChange={(event) => setPress(event.target.valueAsNumber)}
            aria-label="Marble indentation"
            aria-valuetext={press === 0 ? 'Just touching' : press + '% of illustrated travel'}
          />
          Firm grip
        </label>
        <label>
          Roll left
          <input
            type="range"
            min="-60"
            max="60"
            value={roll}
            onChange={(event) => setRoll(event.target.valueAsNumber)}
            aria-label="Marble roll"
            aria-valuetext={roll === 0 ? 'Centered' : `Rolled ${Math.abs(roll)} ${roll < 0 ? 'left' : 'right'}`}
          />
          Roll right
        </label>
      </div>
    </figure>
  )
}

export default function TouchStudy() {
  return (
    <section className="wrap touch-study section" id="touch" aria-labelledby="touch-title">
      <div className="marble-story">
        <div>
          <h2 id="touch-title">How a robot feels a marble</h2>
          <p>
            Try rolling a marble between two fingers with your eyes closed.
            Loosen your grip and it drops. Squeeze too hard and it shoots out.
          </p>
          <p>
            In the DIGIT study, researchers taught a robot to roll a glass
            marble using images from cameras inside its fingertips.
          </p>
          <a className="text-link" href="https://arxiv.org/abs/2005.14679">
            Read the DIGIT paper <ArrowUpRight size={16} />
          </a>
        </div>
        <img
          src="/art/marble-grip.webp"
          srcSet="/art/small/marble-grip-540.webp 540w, /art/marble-grip.webp 1000w"
          sizes="(max-width: 700px) min(390px, 90vw), min(760px, 50vw)"
          width="1000"
          height="900"
          loading="lazy"
          alt="Ink illustration of a mechanical gripper poised around an orange marble."
        />
      </div>
      <div className="touch-detail">
        <div className="touch-inside">
          <img
            src="/art/optical-tip.webp"
            srcSet="/art/small/optical-tip-540.webp 540w, /art/optical-tip.webp 920w"
            sizes="(max-width: 700px) 255px, 210px"
            width="920"
            height="840"
            loading="lazy"
            alt="An optical fingertip taken apart to show the red silicone pad, lights, lens and camera board."
          />
          <div>
            <h3>Inside the fingertip</h3>
            <p>
              A soft pad takes the imprint of the marble. Lights inside the
              fingertip illuminate the dent so a tiny camera can track it as
              the marble rolls.
            </p>
            <p>
              Drag the marble, or use the sliders. The orange arc is where it
              touches the pad. The dark square is the camera’s view, where dots
              printed on the skin show how it stretches.
            </p>
            <a className="text-link" href="https://doi.org/10.3390/s17122762">
              How GelSight measures touch <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <ContactDiagram />
      </div>
    </section>
  )
}
