import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ArrowUp,
  Box,
  Grip,
  Menu,
  X,
} from 'lucide-react'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import { labLinks, research } from './research'
import GraspStudy from './GraspStudy'
import Hero from './Hero'
import { useSmoothNavigation } from './motion'
import { useResearchNavigation } from './researchNavigation'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './styles.css'

function Brand() {
  return (
    <a
      className="brand inline-flex items-center"
      aria-label="Cerebra Labs home"
      href="./"
    >
      <span className="brand-mark" aria-hidden="true" />
      <span>Cerebra Labs</span>
    </a>
  )
}

function ContactLink({
  children = 'Get in touch',
  className = 'button button-dark',
}) {
  return (
    <a className={className} href={labLinks.contact}>
      {children}
      <ArrowUpRight aria-hidden="true" size={17} />
    </a>
  )
}

const sections = [
  ['Research', 'research'],
  ['Approach', 'approach'],
  ['The lab', 'lab'],
]

function Header() {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  useEffect(() => {
    if (!open) return
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    const wide = window.matchMedia('(min-width: 701px)')
    const closeMenu = () => setOpen(false)
    document.addEventListener('keydown', closeOnEscape)
    wide.addEventListener('change', closeMenu)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      wide.removeEventListener('change', closeMenu)
    }
  }, [open])
  return (
    <header className="header">
      <div className="wrap header-inner flex items-center justify-between">
        <Brand />
        <nav className="desktop-nav flex items-center" aria-label="Primary">
          {sections.map(([name, id]) => (
            <a key={id} href={'./#' + id}>
              {name}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <ContactLink className="button button-dark header-contact" />
          <button
            className="menu-button"
            ref={trigger}
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      <nav
        id="mobile-nav"
        className="mobile-nav"
        aria-label="Mobile"
        hidden={!open}
      >
        {sections.map(([name, id]) => (
          <a key={id} href={'./#' + id} onClick={() => setOpen(false)}>
            {name}
            <ArrowRight size={17} />
          </a>
        ))}
      </nav>
    </header>
  )
}

function GraspViewer() {
  const [cloud, setCloud] = useState(true)
  return (
    <section
      id="grasp-viewer"
      className="inspection"
      aria-labelledby="inspection-title"
    >
      <div>
        <h2 id="inspection-title">Inspect the hand.</h2>
        <p>
          Compare the solid geometry of the Shadow Dexterous Hand with points
          sampled from the same surface.
        </p>
        <div
          className="view-switch"
          role="group"
          aria-label="Grasp study rendering"
        >
          <button
            type="button"
            onClick={() => setCloud(false)}
            aria-pressed={!cloud}
          >
            <Box size={14} />
            Solid
          </button>
          <button
            type="button"
            onClick={() => setCloud(true)}
            aria-pressed={cloud}
          >
            <Grip size={14} />
            Points
          </button>
        </div>
      </div>
      <img
        className="grasp"
        width="1320"
        height="1140"
        src={cloud ? '/art/grasp-cloud.webp' : '/art/grasp-solid.webp'}
        alt={
          cloud
            ? 'Point cloud of the robotic hand holding a sphere.'
            : 'Solid view of the same robotic hand and sphere.'
        }
      />
    </section>
  )
}

function Research() {
  const [selected, setSelected] = useState(
    () =>
      research.find((item) => item.slug === history.state?.researchEntry) ||
      research[0],
  )
  return (
    <section
      className="section index-section"
      id="research"
      aria-labelledby="research-title"
    >
      <div className="wrap">
        <div className="index-heading">
          <h2 id="research-title">Research index.</h2>
          <p>
            Our work connects robot movement, world models, and scientific
            discovery.
          </p>
        </div>
        <div className="index-spread">
          <div className="index-entries">
            {research.map((item) => (
              <a
                key={item.slug}
                id={'entry-' + item.slug}
                href={'?research=' + item.slug}
                className={
                  'index-entry' + (selected === item ? ' is-current' : '')
                }
                onFocus={() => setSelected(item)}
                onPointerMove={(event) => {
                  // Restoring the index can place a different row under a stationary pointer.
                  if (
                    event.pointerType !== 'touch' &&
                    (event.movementX || event.movementY)
                  ) {
                    setSelected(item)
                  }
                }}
                onPointerDown={() => setSelected(item)}
              >
                <img
                  className="entry-thumb"
                  style={{ viewTransitionName: 'plate-' + item.slug }}
                  src={item.image}
                  alt=""
                  loading="lazy"
                />
                <div>
                  <span className="field">{item.field}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <ArrowUpRight size={24} strokeWidth={1.4} />
              </a>
            ))}
          </div>
          <figure className="index-figure">
            <a
              className="index-plate"
              href={'?research=' + selected.slug}
              aria-label={'Read ' + selected.title}
              style={{ viewTransitionName: 'plate-' + selected.slug }}
            >
              {research.map((item) => (
                <img
                  key={item.slug}
                  src={item.image}
                  alt=""
                  loading="lazy"
                  width="840"
                  height="510"
                  className={selected === item ? 'visible-plate' : ''}
                />
              ))}
            </a>
            <figcaption>{selected.caption}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

const stages = [
  {
    name: 'Perception',
    title: 'Where is the object?',
    copy: 'Sight locates the sphere. Touch and the position of each joint tell the robot where its fingers are in relation to it.',
  },
  {
    name: 'Reasoning',
    title: 'Will the sphere slip?',
    copy: 'A world model can predict how the sphere might move as the fingers close. Those predictions can guide the next movement.',
  },
  {
    name: 'Action',
    title: 'How much grip is enough?',
    copy: 'The fingers close and lift. As the load shifts, feedback can guide a change in grip before the object falls.',
  },
]

function Approach() {
  const [index, setIndex] = useState(0)
  const buttons = useRef([])
  const stage = stages[index]
  function navigate(event, current) {
    const next = {
      ArrowRight: (current + 1) % stages.length,
      ArrowLeft: (current + stages.length - 1) % stages.length,
      End: stages.length - 1,
      Home: 0,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setIndex(next)
    buttons.current[next].focus()
  }
  return (
    <section
      id="approach"
      className="approach section"
      aria-labelledby="approach-title"
    >
      <div className="wrap method-spread">
        <div className="method-copy">
          <p className="section-name">Approach</p>
          <h2 id="approach-title">
            From sensing <br />
            to action.
          </h2>
          <p className="method-intro">
            A single grasp brings perception, reasoning, and movement into the
            same loop.
          </p>
          <div
            role="tablist"
            aria-label="Parts of the model"
            className="stage-tabs"
          >
            {stages.map((s, i) => (
              <button
                key={s.name}
                id={'stage-' + i}
                role="tab"
                type="button"
                aria-selected={i === index}
                aria-controls="stage-panel"
                tabIndex={i === index ? 0 : -1}
                ref={(el) => {
                  buttons.current[i] = el
                }}
                onKeyDown={(e) => navigate(e, i)}
                onClick={() => setIndex(i)}
              >
                {s.name}
              </button>
            ))}
          </div>
          <div
            className="stage-panel"
            role="tabpanel"
            tabIndex="0"
            id="stage-panel"
            aria-labelledby={'stage-' + index}
          >
            <div key={stage.name} className="stage-text">
              <h3>{stage.title}</h3>
              <p>{stage.copy}</p>
            </div>
          </div>
        </div>
        <GraspStudy />
      </div>
    </section>
  )
}

function Lab() {
  return (
    <section id="lab" className="lab section" aria-labelledby="lab-title">
      <div className="wrap lab-spread">
        <div className="lab-copy">
          <p className="section-name">The lab</p>
          <h2 id="lab-title">Learning from the physical world.</h2>
          <p className="lab-statement">
            Cerebra Labs studies how machines learn through experience. In San
            Francisco, our team is working toward AI that can design an
            experiment and learn from the result.
          </p>
          <dl className="lab-directory">
            <div>
              <dt>Founder</dt>
              <dd>
                <a className="text-link" href={labLinks.founder}>
                  Shiva Mudide <ArrowUpRight size={15} />
                </a>
              </dd>
            </div>
            <div>
              <dt>Team backgrounds</dt>
              <dd>Google, Caltech, Anthropic, MIT, and Broadcom</dd>
            </div>
          </dl>
          <a className="lab-profile text-link" href={labLinks.profile}>
            Company profile <ArrowUpRight size={15} />
          </a>
        </div>
        <a
          className="essay-plate"
          href={labLinks.essay}
          aria-label="Read Can Flailing Fish Learn to Leap? by Shiva Mudide"
        >
          <div className="publication-scene">
            <div className="essay-volume">
              <div className="volume-face">
                <div className="volume-imprint">Cerebra Labs</div>
                <h3>
                  Can Flailing Fish
                  <br />
                  <em>Learn to Leap?</em>
                </h3>
                <img
                  src="/art/leaping-fish.webp"
                  alt=""
                  width="880"
                  height="500"
                  loading="lazy"
                />
                <div className="volume-author">Shiva Mudide</div>
              </div>
            </div>
          </div>
          <div className="essay-caption">
            <span>
              Founder’s essay <time dateTime="2026-12-01">December 2026</time>
            </span>
            <span className="essay-action">
              Read the essay <ArrowUpRight size={16} />
            </span>
          </div>
        </a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-nav">
          <ContactLink className="contact-line">Contact the lab</ContactLink>
          <nav aria-label="External profiles">
            <a href={labLinks.linkedIn}>
              LinkedIn <ArrowUpRight size={13} />
            </a>
            <a href={labLinks.profile}>
              Y Combinator <ArrowUpRight size={13} />
            </a>
          </nav>
        </div>
        <div className="footer-signature">
          <Brand />
        </div>
        <div className="footer-foot">
          <span>© 2026 Cerebra Labs</span>
          <a href="#top">
            Back to top <ArrowUp size={13} />
          </a>
        </div>
      </div>
    </footer>
  )
}

function Brief({ item }) {
  const next = research[(research.indexOf(item) + 1) % research.length]
  return (
    <article className="wrap brief">
      <a className="text-link" href="./#research">
        <ArrowLeft size={16} /> All research
      </a>
      <header className="brief-header">
        <div className="kicker">
          <i />
          {item.field}
        </div>
        <h1>{item.title}</h1>
        <p>{item.description}</p>
      </header>
      <figure className="brief-plate">
        <img
          style={{ viewTransitionName: 'plate-' + item.slug }}
          src={item.image}
          width="840"
          height="510"
          alt={item.alt}
        />
        <figcaption>{item.caption}</figcaption>
      </figure>
      <div className="brief-body">
        <aside>
          <span className="field">Research focus</span>
          <p>{item.focus}</p>
        </aside>
        <div>
          <h2>{item.question}</h2>
          {item.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <a className="text-link" href={labLinks.profile}>
            Read the lab’s research statement <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
      {item.slug === 'robot-manipulation' && <GraspViewer />}
      <a className="next-brief" href={'?research=' + next.slug}>
        <span>
          <span className="field">Next research area</span>
          <strong>{next.title}</strong>
        </span>
        <ArrowRight size={25} />
      </a>
    </article>
  )
}

function App() {
  useSmoothNavigation()
  const slug = useResearchNavigation()
  const item = research.find((r) => r.slug === slug)
  useEffect(() => {
    document.title = item
      ? item.title + ' | Cerebra Labs'
      : 'Cerebra Labs — Embodied AI Research'
    document.querySelector('meta[name="description"]').content =
      item?.description ||
      'Cerebra Labs is an embodied AI research lab studying how machines can learn through sight, touch, and movement.'
  }, [item])
  useEffect(() => {
    // Handle external deep links once React has mounted the initial document.
    if (location.hash)
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <div id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex="-1">
        {item ? (
          <Brief item={item} />
        ) : slug ? (
          <div className="wrap brief">
            <h1>Research area unavailable</h1>
            <a className="text-link" href="./#research">
              Browse research <ArrowRight size={16} />
            </a>
          </div>
        ) : (
          <>
            <Hero />
            <Research />
            <Approach />
            <Lab />
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
