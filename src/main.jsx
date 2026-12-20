import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown,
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
import './styles.css'

function Brand() {
  return (
    <a
      className="brand inline-flex items-center"
      aria-label="Cerebra Labs home"
      href="./"
    >
      <img src="/mark.svg" width="35" height="35" alt="" />
      Cerebra Labs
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

function Hero() {
  const [cloud, setCloud] = useState(false)
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-grid" aria-hidden="true" />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="kicker">
            <i />
            Embodied AI research
          </div>
          <h1 id="hero-title">
            Intelligence,
            <br />
            embodied.
          </h1>
          <p>
            We build AI that learns through sight, touch, and movement. One
            model to reason and act in the physical world.
          </p>
          <div className="hero-actions flex flex-wrap items-center">
            <a className="button button-dark" href="#research">
              Explore research <ArrowDown size={17} />
            </a>
            <a className="text-link" href="#approach">
              Our approach <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <figure className="hero-art">
          <div className="art-frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="art-window">
            <img
              className="grasp"
              src={cloud ? '/art/grasp-cloud.webp' : '/art/grasp-solid.webp'}
              alt={
                cloud
                  ? 'Point cloud of a Shadow Dexterous Hand holding an orange sphere.'
                  : 'A cobalt Shadow Dexterous Hand holding an orange sphere.'
              }
              width="1320"
              height="1140"
              fetchPriority="high"
            />
          </div>
          <figcaption className="figure-meta">
            <span className="figure-number">Fig. 01</span> Shadow Hand grasp
            study
          </figcaption>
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
              <Box size={13} />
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
        </figure>
      </div>
    </section>
  )
}

function Affiliations() {
  return (
    <div className="affiliations">
      <div className="wrap affiliations-inner">
        <span className="affiliation-label">Team backgrounds</span>
        <ul className="affiliation-list" aria-label="Team backgrounds">
          <li className="google">Google</li>
          <li className="caltech">Caltech</li>
          <li className="anthropic">Anthropic</li>
          <li aria-label="MIT">
            <svg
              className="mit-mark"
              aria-hidden="true"
              viewBox="0 0 54 28"
              fill="currentColor"
            >
              <path d="M0 0h6v28H0zm9 0h6v19H9zm9 0h6v28h-6zm9 0h6v6h-6zm0 9h6v19h-6zm9-9h18v6H36zm0 9h6v19h-6z" />
            </svg>
          </li>
          <li className="broadcom">Broadcom</li>
        </ul>
      </div>
    </div>
  )
}

function Research() {
  return (
    <section
      className="section wrap"
      id="research"
      aria-labelledby="research-title"
    >
      <div className="section-intro">
        <div>
          <div className="kicker">
            <i />
            Research areas
          </div>
          <h2 id="research-title">Inside the research.</h2>
        </div>
        <p>
          From learning how an object moves to reasoning about the structure of
          a material.
        </p>
      </div>
      <div className="research-grid grid">
        {research.map((item) => (
          <a
            className="research-card group"
            href={'?research=' + item.slug}
            key={item.slug}
          >
            <div className="research-cover">
              <img
                src={item.image}
                alt=""
                loading="lazy"
                width="840"
                height="510"
              />
            </div>
            <div className="research-caption">
              <span className="field">{item.field}</span>
              <div className="flex items-center justify-between gap-3">
                <h3>{item.title}</h3>
                <ArrowUpRight className="card-arrow" size={21} />
              </div>
              <p>{item.description}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

const stages = [
  {
    name: 'Perception',
    title: 'What does the robot sense?',
    copy: 'Vision, language, audio, touch, and body state give the model a shared picture of the scene.',
    image: '/art/perception.webp',
    caption: 'Five sensory signals converge into a shared representation.',
  },
  {
    name: 'Reasoning',
    title: 'What might happen next?',
    copy: 'The model connects an instruction with its physical context, reasoning about how the scene may change as the robot acts.',
    image: '/art/reasoning.webp',
    caption: 'A highlighted reasoning path connects possible physical states.',
  },
  {
    name: 'Action',
    title: 'How should the robot move?',
    copy: 'Fast motor responses turn a decision into movement. The next observation tells the robot how that movement changed its world.',
    image: '/art/action.webp',
    caption:
      'A motion trajectory passes through a sequence of physical states.',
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
      <div className="wrap approach-layout">
        <div className="approach-copy">
          <div className="kicker">
            <i />
            Our approach
          </div>
          <h2 id="approach-title">
            One model.
            <br />
            Many senses.
          </h2>
          <p>
            Physical intelligence begins with a loop between sensing, reasoning,
            and acting. Explore each part of the loop.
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
        </div>
        <div
          className="stage-panel"
          role="tabpanel"
          tabIndex="0"
          id="stage-panel"
          aria-labelledby={'stage-' + index}
        >
          <div className="stage-image">
            <img
              src={stage.image}
              alt={stage.caption}
              loading="lazy"
              width="840"
              height="510"
            />
          </div>
          <div className="stage-text">
            <h3>{stage.title}</h3>
            <p>{stage.copy}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Lab() {
  return (
    <section id="lab" className="section wrap lab" aria-labelledby="lab-title">
      <div className="kicker">
        <i />
        The lab
      </div>
      <div className="lab-grid">
        <div>
          <h2 id="lab-title">
            A robotics lab in
            <br />
            San Francisco.
          </h2>
          <p>
            We study how machines can learn from physical experience. Our
            long-term goal is to use that understanding to make scientific
            discoveries.
          </p>
          <a className="text-link" href={labLinks.profile}>
            Company profile <ArrowUpRight size={16} />
          </a>
        </div>
        <article className="founder-note">
          <span className="field">From the founder</span>
          <h3>Can Flailing Fish Learn to Leap?</h3>
          <p>
            Shiva Mudide on creativity, scientific discovery, and the case for
            embodied intelligence.
          </p>
          <a className="text-link" href={labLinks.essay}>
            Read the essay <ArrowUpRight size={16} />
          </a>
        </article>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-top">
          <div>
            <div className="kicker">
              <i />
              Contact
            </div>
            <h2>Talk to the lab.</h2>
          </div>
          <ContactLink className="button button-light">
            Contact the team
          </ContactLink>
        </div>
        <div className="footer-bottom">
          <Brand />
          <span className="copyright">© 2026 Cerebra Labs</span>
          <nav aria-label="External profiles">
            <a href={labLinks.linkedIn}>
              LinkedIn <ArrowUpRight size={13} />
            </a>
            <a href={labLinks.profile}>
              Y Combinator <ArrowUpRight size={13} />
            </a>
          </nav>
          <a className="to-top" href="#top" aria-label="Back to top">
            <ArrowUp size={18} />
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
      <figure>
        <img src={item.image} width="840" height="510" alt={item.alt} />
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
  const slug = new URLSearchParams(window.location.search).get('research')
  const item = research.find((r) => r.slug === slug)
  useEffect(() => {
    if (item) {
      document.title = item.title + ' | Cerebra Labs'
      document.querySelector('meta[name="description"]').content =
        item.description
    }
    // A direct section link can arrive before React has mounted its target.
    if (window.location.hash)
      document
        .getElementById(window.location.hash.slice(1))
        ?.scrollIntoView({ behavior: 'instant' })
  }, [item])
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
            <Affiliations />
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
