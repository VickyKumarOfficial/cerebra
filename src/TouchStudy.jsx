import React, { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import './touch.css'

// Cross-section of a circular marble in a compliant pad. The highlighted
// arc is the portion below the resting surface, not measured sensor data.
export function ContactDiagram() {
  const [press, setPress] = useState(55)
  const depth = 28 * press / 100
  const radius = 55
  const half = Math.sqrt(depth * (2 * radius - depth))
  const contact = `M${180 - half} 131 a${radius} ${radius} 0 0 0 ${half * 2} 0`
  return (
    <figure className="contact-drawing">
      <svg viewBox="0 0 360 208" role="img" aria-label="A marble presses into a soft pad. The orange arc shows where the two surfaces touch.">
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
          <path d="M5 131H355M180 7V204" strokeDasharray="5 4" />
          <g transform={`translate(180 ${76 + depth})`}>
            <circle r={radius} fill="var(--color-paper)" strokeWidth="1.5" />
            <path d="M-48 26A55 55 0 0 0 36 -41C58 12 0 55 -48 26" fill="url(#stipple)" stroke="none" />
            <ellipse rx="14" ry="8" transform="translate(-22 -26) rotate(-38)" fill="#ff7442" stroke="none" />
            <path d="M-44 -14Q-36 -38 -9 -45M-5 0H5M0 -5V5" />
          </g>
          <path d={contact} stroke="#e14a12" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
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
    </figure>
  )
}

export default function TouchStudy() {
  return (
    <section className="wrap touch-study section" id="touch" aria-labelledby="touch-title">
      <div className="marble-story">
        <div>
          <h2 id="touch-title">How a robot<br /> <em>feels a marble.</em></h2>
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
          sizes="(max-width: 700px) min(390px, 90vw), min(640px, 42vw)"
          width="1000"
          height="900"
          loading="lazy"
          alt="Ink illustration of a mechanical gripper poised around an orange marble."
        />
      </div>
      <div className="touch-detail">
        <img
          src="/art/optical-tip.webp"
          srcSet="/art/small/optical-tip-540.webp 540w, /art/optical-tip.webp 920w"
          sizes="(max-width: 1000px) 255px, min(410px, 25vw)"
          width="920"
          height="840"
          loading="lazy"
          alt="An optical fingertip taken apart to show the red silicone pad, lights, lens and camera board."
        />
        <div>
          <h3>Inside the fingertip</h3>
          <p>
            A soft pad takes the imprint of the marble. Lights inside the
            fingertip illuminate the dent so a tiny camera can track it as the
            marble rolls.
          </p>
          <p>
            Move the slider to press the marble deeper. The orange arc shows
            how much of its surface touches the pad.
          </p>
          <a className="text-link" href="https://doi.org/10.3390/s17122762">
            How GelSight measures touch <ArrowUpRight size={16} />
          </a>
        </div>
        <ContactDiagram />
      </div>
    </section>
  )
}
