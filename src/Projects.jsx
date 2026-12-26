import React, { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Download } from 'lucide-react'
import { research } from './research'
import { researchPath } from './seo'
import { posts, postPath } from './posts'
import Enterprise from './Enterprise'

const inbox = import.meta.env.VITE_CONTACT_EMAIL

const plans = [
  {
    id: 'pilot',
    name: 'Pilot',
    art: 'watch',
    summary: 'Find out whether one handling task is feasible.',
    scope: 'One task on one robot',
    start: 'You need to find out whether the task is feasible.',
    terms: 'Quote per pilot',
    deliverables: [
      'A baseline test',
      'A review of failed attempts',
      'A recommendation for the next trial',
    ],
  },
  {
    id: 'integration',
    name: 'Integration',
    art: 'gears',
    summary: 'Run a tested behavior on your own equipment.',
    scope: 'An end-to-end workflow',
    start: 'The behavior works and you have a baseline to compare against.',
    terms: 'Quote per integration',
    deliverables: [
      'A sensor and controller review',
      'Tests on your target hardware',
      'A handoff guide for your engineers',
    ],
  },
  {
    id: 'partnership',
    name: 'Research partnership',
    art: 'scope',
    summary: 'Run a series of experiments with the lab.',
    scope: 'A joint research program',
    start: 'You have an open question that needs a series of experiments.',
    terms: 'Quote by milestone',
    deliverables: [
      'A shared research question',
      'An experiment plan and evaluation criteria',
      'Findings at each review',
    ],
  },
]

// Sold through a brief that covers several tasks, so it has no card of its own.
const enterprise = { id: 'enterprise', name: 'Enterprise program' }
const choices = [...plans, enterprise]

const taskPrompts = [
  { id: 'task', label: 'Task', hint: 'What should the robot do, and what goes wrong today?', rows: 3 },
  { id: 'hardware', label: 'Robot and sensors', hint: 'Models, if you know them.', rows: 1 },
  { id: 'success', label: 'A successful trial', hint: 'What would you need to see, and how often?', rows: 2 },
]
const enterprisePrompts = [
  { id: 'task', label: 'Tasks', hint: 'List them in order, starting with the one whose failures cost you most.', rows: 3 },
  { id: 'hardware', label: 'Sites and hardware', hint: 'The robots, grippers, sensors and controllers at each site.', rows: 2 },
  { id: 'success', label: 'A successful trial', hint: 'Who decides that a trial has passed, and what do they need to see?', rows: 2 },
  { id: 'requirements', label: 'Requirements', hint: 'Security, procurement and data handling.', rows: 1 },
]

const questions = [
  [
    'What determines the price?',
    'The number of tasks, the hardware we need to work with and the range of test conditions all affect the quote. A single pick on a fixed bench takes less testing than the same pick across several grippers.',
  ],
  [
    'What should I include in a request?',
    'Describe the object, what the robot should do and what goes wrong today. Include the robot model and sensors if you know them.',
  ],
  [
    'How do we scope a simulation?',
    'Name the simulator and the conditions you need to reproduce on a physical robot. Specify which tests you want to run in each environment.',
  ],
  [
    'Do I need a pilot first?',
    'If you already have a working behavior and a baseline, start with Integration. Choose a Pilot when you still need to test feasibility.',
  ],
]

const applications = [
  {
    study: 'robot-manipulation',
    title: 'Picking moving objects',
    detail:
      'Shift a part after the arm starts reaching. Compare how often the gripper recovers the pick with how often it succeeds on a stationary part.',
    outcome: 'Successful placements and dropped objects',
    plan: 'pilot',
  },
  {
    study: 'unified-world-models',
    title: 'Combining sensor signals',
    detail:
      'As the gripper closes around a cup, the fingers block the camera. Use joint positions and touch to track where the cup goes during the lift.',
    outcome: 'Tracking error while the object is out of view',
    plan: 'integration',
  },
  {
    study: 'scientific-discovery',
    title: 'Choosing the next experiment',
    detail:
      'Several crystal structures can explain the same observation. Ask a model to choose a measurement that distinguishes between them, then test its prediction.',
    outcome: 'Predictions that hold up against a new measurement',
    plan: 'partnership',
  },
]

function ProjectLink({ plan, children }) {
  return (
    <a className="cover-link" href={'/contact/?plan=' + plan}>
      {children} <ArrowRight size={17} />
    </a>
  )
}

// "note" picks the line under each plan: its scope, or when to start there.
function PlanList({ note }) {
  return (
    <div className="project-list">
      {plans.map((plan) => (
        <a key={plan.id} href={'/pricing/#' + plan.id}>
          <img
            src={'/art/ink/' + plan.art + '-thumb.webp'}
            alt=""
            loading="lazy"
            width="140"
            height="96"
          />
          <span>
            {plan.name}
            <small>{plan[note]}</small>
          </span>
          <ArrowUpRight strokeWidth={1.4} />
        </a>
      ))}
    </div>
  )
}

export function ProjectStart() {
  return (
    <section id="lab" className="project-start" aria-labelledby="start-title">
      <div className="wrap project-layout">
        <div>
          <h2 id="start-title">Start with one task</h2>
          <p>
            A robot picks up a part on the bench. Move the part a few
            centimeters and it misses. A pilot can help pinpoint what changed.
          </p>
          <div className="cover-actions">
            <a className="cover-link" href="/pricing/">
              Compare plans <ArrowRight size={17} />
            </a>
            <a className="text-link" href="/about/">
              About the lab <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <PlanList note="scope" />
      </div>
    </section>
  )
}

export function Solutions() {
  const [active, setActive] = useState(applications[0])
  const study = research.find((item) => item.slug === active.study)
  const plan = plans.find((item) => item.id === active.plan)
  const guide = posts.find((post) => post.study === active.study)
  return (
    <>
      <section className="project-page solutions" data-enter="">
        <div className="wrap">
          <header className="page-intro">
            <h1>
              Robotics <em>solutions.</em>
            </h1>
            <p>
              Choose a task to see how we would test it and which plan fits the
              work.
            </p>
          </header>
          <div className="solution-layout">
            <div
              className="solution-list"
              role="group"
              aria-label="Choose a task"
            >
              {applications.map((item) => (
                <button
                  key={item.study}
                  type="button"
                  aria-pressed={active === item}
                  onClick={() => setActive(item)}
                  aria-controls="task"
                >
                  {item.title} <ArrowRight size={21} strokeWidth={1.5} />
                </button>
              ))}
            </div>
            <a
              href={researchPath(study)}
              aria-label={'Read ' + study.title}
              className="task-art"
            >
              <img key={study.slug} src={study.image} width="1200" height="729" alt={study.alt} />
            </a>
            <article className="task" id="task" aria-live="polite">
              <p>{active.detail}</p>
              <dl>
                <dt>What to measure</dt>
                <dd>{active.outcome}</dd>
              </dl>
              <div className="cover-actions">
                <a href={'/pricing/#' + plan.id} className="cover-link">
                  See {plan.name.toLowerCase()} pricing <ArrowRight size={16} />
                </a>
                <a href={researchPath(study)} className="text-link">
                  Read the research <ArrowUpRight size={16} />
                </a>
              </div>
              {guide && <a className="text-link task-guide" href={postPath(guide)}>{guide.title} <ArrowUpRight size={16} /></a>}
            </article>
          </div>
        </div>
      </section>
      <section className="starting" aria-labelledby="starting-title">
        <div className="wrap project-layout">
          <div>
            <h2 id="starting-title">Where to start</h2>
            <p>
              Pick the line that describes you today. Each plan leaves you with
              something to use: a recommendation, a handoff guide or a set of
              findings.
            </p>
          </div>
          <PlanList note="start" />
        </div>
      </section>
    </>
  )
}

export function Pricing() {
  return (
    <>
      <section className="project-page pricing" data-enter="">
        <div className="wrap">
          <header className="page-intro">
            <h1>
              Plans &amp; <em>pricing.</em>
            </h1>
            <p>
              Each project starts with a quote based on your hardware, the task
              and how you’ll measure success.
            </p>
          </header>
          <div className="plan-grid">
            {plans.map((plan) => (
              <article className="plan" id={plan.id} key={plan.id}>
                <img
                  src={'/art/ink/' + plan.art + '.webp'}
                  alt=""
                  width="840"
                  height="510"
                />
                <h2>{plan.name}</h2>
                <p>{plan.summary}</p>
                <div className="price">{plan.terms}</div>
                <ul>
                  {plan.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <ProjectLink plan={plan.id}>
                  {inbox ? 'Request a quote' : 'Prepare a brief'}
                </ProjectLink>
              </article>
            ))}
          </div>
        </div>
      </section>
      <Enterprise full />
      <section className="questions">
        <div className="wrap project-layout">
          <h2>Pricing questions</h2>
          <div>
            {questions.map(([question, answer]) => (
              <div key={question}>
                <h3>{question}</h3>
                <p>{answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export function About() {
  return (
    <>
    <section className="project-page about" data-enter="">
      <div className="wrap project-layout">
        <div>
          <h1>
            About <em>the lab.</em>
          </h1>
          <p>
            Cerebra Labs studies how robots learn through physical experience. A
            grasp gives us a way to test that learning, from the first camera
            frame to the moment a hand feels weight.
          </p>
          <p>
            We study how a model connects language, vision and touch. With
            robotics teams, we can test one question at a time. How gently
            can a hand pick up an apple without bruising it?
          </p>
          <div className="cover-actions">
            <a href="/#research" className="cover-link">
              Read our research <ArrowRight size={17} />
            </a>
            <a
              className="text-link"
              href="/research/robot-manipulation/#grasp-viewer"
            >
              Inspect the hand <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <img
          className="about-study"
          src="/art/ink/apple.webp"
          width="1210"
          height="506"
          alt="An articulated metal hand cradles a ripe apple."
        />
      </div>
    </section>
    <section className="starting" aria-labelledby="open-questions">
      <div className="wrap project-layout">
        <h2 id="open-questions">Questions we are working on</h2>
        <div className="project-list">
          {research.map((item) => (
            <a key={item.slug} href={researchPath(item)}>
              <img src={item.image.replace('.webp', '-thumb.webp')} alt="" loading="lazy" width="160" height="97" />
              <span>
                {item.question}
                <small>{item.title}</small>
              </span>
              <ArrowUpRight strokeWidth={1.4} />
            </a>
          ))}
        </div>
      </div>
    </section>
    </>
  )
}

export function Contact() {
  const [plan, setPlan] = useState()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('plan')
    setPlan(choices.find((item) => item.id === requested))
    setReady(true)
  }, [])
  const [answers, setAnswers] = useState({})
  const [status, setStatus] = useState('')
  const subject = plan ? plan.name + ' quote request' : 'Project inquiry'
  const prompts = plan === enterprise ? enterprisePrompts : taskPrompts
  const message = prompts
    .filter(({ id }) => answers[id]?.trim())
    .map(({ id, label }) => label + '\n' + answers[id].trim())
    .join('\n\n')
  const brief = subject + '\n\n' + message

  function prepareBrief(event) {
    event.preventDefault()
    if (!answers.task?.trim()) {
      setStatus('Describe the task in your project brief.')
      event.currentTarget.elements.task.focus()
      return
    }
    if (inbox) {
      location.href =
        'mailto:' +
        inbox +
        '?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(message)
      return
    }
    const file = new Blob([brief + '\n'], { type: 'text/plain;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'cerebra-' + (plan?.id || 'project') + '-brief.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    setStatus('Project brief downloaded.')
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief)
      setStatus('Project brief copied.')
    } catch {
      setStatus('Copying is blocked in this browser. Download the brief instead.')
    }
  }

  return (
    <section className="project-page contact" data-enter="">
      <div className="wrap project-layout">
        <div>
          <h1>
            {inbox ? (
              <>
                Contact <em>the lab.</em>
              </>
            ) : (
              <>
                Plan a <em>project.</em>
              </>
            )}
          </h1>
          <p>
            Describe what the robot needs to do, which hardware you use and what
            a successful trial would look like.
          </p>
          <a href="/pricing/" className="text-link">
            Compare plans <ArrowUpRight size={16} />
          </a>
          <img className="draft-hand" src="/art/ink/draft.webp" width="1080" height="624"
            alt="A robot hand draws a fine line with an orange pencil." />
        </div>
        <form onSubmit={prepareBrief}>
          <label htmlFor="plan">Project plan</label>
          <select
            id="plan"
            value={plan?.id || ''}
            onChange={(event) => {
              setPlan(choices.find((item) => item.id === event.target.value))
              setStatus('')
            }}
          >
            <option value="">Help me choose</option>
            {choices.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          {prompts.map(({ id, label, hint, rows }) => (
            <div className="prompt" key={id}>
              <label htmlFor={id}>{label}</label>
              <textarea
                disabled={!ready}
                id={id}
                rows={rows}
                required={id === 'task'}
                maxLength={800}
                aria-describedby={id + '-hint'}
                value={answers[id] || ''}
                onChange={(event) => {
                  setAnswers({ ...answers, [id]: event.target.value })
                  setStatus('')
                }}
              />
              <p className="form-hint" id={id + '-hint'}>{hint}</p>
            </div>
          ))}
          <p className="form-hint form-privacy">
            {inbox
              ? 'Review and send the draft in your email app.'
              : 'Your brief stays on this device. Download a copy to share with your team.'}
          </p>
          <div className="cover-actions">
            <button className="cover-link" type="submit" disabled={!ready}>
              {inbox ? (
                <>
                  Open email draft <ArrowUpRight size={17} />
                </>
              ) : (
                <>
                  Download brief <Download size={17} />
                </>
              )}
            </button>
            <button
              className="text-link"
              type="button"
              onClick={copyBrief}
              disabled={!message.trim()}
            >
              Copy brief
            </button>
          </div>
          <p role="status" className="form-hint">
            {status}
          </p>
        </form>
      </div>
    </section>
  )
}
