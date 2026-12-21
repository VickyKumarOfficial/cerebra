import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, Rss } from 'lucide-react'
import { posts, postPath } from './posts'
import { research } from './research'
import { ContactDiagram } from './TouchStudy'
import './journal.css'

function Published({ post }) {
  const label = new Date(post.date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  return <time dateTime={post.date}>{label}</time>
}

function Illustration({ post, small = false }) {
  const compact = post.image.includes('/ink/')
    ? post.image.replace('.webp', '-540.webp')
    : post.image.replace('/art/', '/art/small/').replace('.webp', '-540.webp')
  return (
    <img
      className="journal-art"
      src={small ? compact : post.image}
      width="540"
      height="360"
      alt={small ? '' : post.alt}
      loading={small ? 'lazy' : 'eager'}
    />
  )
}

function StoryList({ items }) {
  return (
    <div className="story-list">
      {items.map((post) => (
        <a href={postPath(post)} className="story" key={post.slug}>
          <Illustration post={post} small />
          <div>
            <span className="field">{post.topic}</span>
            <h3>{post.title}</h3>
          </div>
          <ArrowUpRight size={23} strokeWidth={1.5} />
        </a>
      ))}
    </div>
  )
}

export function RecentPosts() {
  return (
    <section className="journal-recent" aria-labelledby="journal-title">
      <div className="wrap">
        <div>
          <h2 id="journal-title">From the <em>journal.</em></h2>
          <a className="text-link" href="/blog/">All articles <ArrowRight size={17} /></a>
        </div>
        <StoryList items={posts.slice(0, 3)} />
      </div>
    </section>
  )
}

function JournalIndex() {
  const [lead, ...others] = posts
  return (
    <div className="journal journal-index">
      <div className="wrap">
        <header className="journal-head">
          <h1>Robotics <em>journal.</em></h1>
          <a className="text-link" href="/feed.xml"><Rss size={16} /> RSS feed</a>
        </header>
        <a className="journal-feature" href={postPath(lead)}>
          <Illustration post={lead} />
          <div>
            <Published post={lead} />
            <h2>{lead.title}</h2>
            <p>{lead.intro}</p>
            <span className="cover-link">Read the article <ArrowRight size={18} /></span>
          </div>
        </a>
      </div>
      <section className="wrap journal-more">
        <div>
          <h2>More articles</h2>
          <a className="text-link" href="/#research">Explore the research <ArrowRight size={17} /></a>
        </div>
        <StoryList items={others} />
      </section>
    </div>
  )
}

function PickCalculator() {
  const [counts, setCounts] = useState(['100', '84', '12'])
  const [jobs, first, recovered] = counts.map(Number)
  const valid = counts.every((n) => /^\d{1,8}$/.test(n)) && jobs > 0 && first + recovered <= jobs
  function percent(n) {
    return Number((100 * n / jobs).toFixed(1)) + '%'
  }
  return (
    <fieldset className="pick-calc">
      <legend>Pick success calculator</legend>
      <div>
        {['Jobs started', 'First-try successes', 'Recovered jobs'].map((label, i) => (
          <label key={label}>
            {label}
            <input type="number" min={i === 0 ? 1 : 0} max="99999999" step="1"
              value={counts[i]} onChange={(e) => setCounts(counts.map((n, j) => i === j ? e.target.value : n))} />
          </label>
        ))}
      </div>
      <output aria-live="polite">
        {valid ? (
          <>First-pass success <strong>{percent(first)}</strong> · Eventual success <strong>{percent(first + recovered)}</strong></>
        ) : 'Use whole numbers. Start with at least one job and count each completed job once.'}
      </output>
    </fieldset>
  )
}

function Article({ post }) {
  const related = research.find((item) => item.slug === post.study)
  const next = posts[(posts.indexOf(post) + 1) % posts.length]
  return (
    <article className="wrap journal article">
      <a className="text-link" href="/blog/"><ArrowLeft size={17} /> Robotics journal</a>
      <header className="article-head">
        <div>
          <h1>{post.title}</h1>
          <p>{post.intro}</p>
          <div className="byline"><a href="/about/">Cerebra Labs</a> · <Published post={post} /></div>
        </div>
        <Illustration post={post} />
      </header>
      <div className="reading">
        <aside>
          <nav aria-label="In this article">
            {post.sections.map(({ heading }, i) => <a key={heading} href={'#part-' + (i + 1)}>{heading}</a>)}
          </nav>
          <a className="text-link" href="/feed.xml"><Rss size={15} /> RSS feed</a>
        </aside>
        <div className="article-copy">
          {post.sections.map(({ heading, paragraphs, tool }, i) => (
            <section key={heading} id={'part-' + (i + 1)}>
              <h2>{heading}</h2>
              {paragraphs.map((text) => <p key={text}>{text}</p>)}
              {tool === 'calculator' && <PickCalculator />}
              {tool === 'touch' && <ContactDiagram />}
              {tool === 'log' && (
                <a className="cover-link" download href="/pick-trial-log.csv">Download the trial log (CSV) <Download size={17} /></a>
              )}
            </section>
          ))}
          <section className="citations">
            <h2>Research papers</h2>
            {post.references.map(([name, href]) => (
              <a key={href} href={href}>{name} <ArrowUpRight size={16} /></a>
            ))}
          </section>
          <div className="cover-actions">
            <a className="cover-link" href="/solutions/">Explore solutions <ArrowRight size={16} /></a>
            <a className="text-link" href={'/research/' + related.slug + '/'}>{related.title} <ArrowUpRight size={16} /></a>
          </div>
        </div>
      </div>
      <a className="next-brief" href={postPath(next)}>
        <span><span className="field">Read next</span><strong>{next.title}</strong></span>
        <ArrowRight size={22} />
      </a>
    </article>
  )
}

export function Journal({ post }) {
  return post ? <Article post={post} /> : <JournalIndex />
}
