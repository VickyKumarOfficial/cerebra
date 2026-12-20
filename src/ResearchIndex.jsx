import React, { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Minus, Plus } from 'lucide-react'
import { research } from './research'
import WorldModelKey from './WorldModelKey'
import { useMediaQuery, useVisibleElement } from './motion'

function ResearchFigure({ item, request = 0 }) {
  const isWorldModel = item.slug === 'unified-world-models'
  const plate = useRef(null)
  const player = useRef(null)
  const lastRequest = useRef(request)
  const visible = useVisibleElement(plate)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [pictured, setPictured] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = player.current
    if (!visible || reduced || failed) {
      video.pause()
      return
    }
    const restart = request !== lastRequest.current
    lastRequest.current = request
    if (!video.getAttribute('src')) video.src = item.film
    if (restart) video.currentTime = 0
    if (restart || !video.ended) {
      video.play().catch(() => {
        /* Browsers that block inline playback keep the still. */
      })
    }
    return () => video.pause()
  }, [visible, reduced, failed, request, item.film])

  return (
    <figure className="index-figure" id={'preview-' + item.slug}>
      <a
        ref={plate}
        className={isWorldModel ? 'index-plate world-scene' : 'index-plate'}
        href={'?research=' + item.slug}
        aria-label={'Read ' + item.title}
        style={{ viewTransitionName: 'plate-' + item.slug }}
      >
        <img
          className="visible-plate"
          src={item.image}
          alt=""
          loading="lazy"
          width="840"
          height="510"
        />
        <video
          ref={player}
          className={
            pictured && !reduced ? 'plate-film is-playing' : 'plate-film'
          }
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          onPlaying={() => setPictured(true)}
          onEnded={() => setPictured(false)}
          onError={() => {
            setPictured(false)
            setFailed(true)
          }}
        />
        {isWorldModel && (
          <WorldModelKey player={player} showingFilm={pictured && !reduced} />
        )}
      </a>
      <figcaption>{item.filmCaption}</figcaption>
    </figure>
  )
}

export default function Research() {
  const compact = useMediaQuery('(max-width: 700px)')
  const [selected, setSelected] = useState(
    () =>
      research.find((item) => item.slug === history.state?.researchEntry) ||
      research[0],
  )
  const [expanded, setExpanded] = useState(
    () => history.state?.researchPreview || null,
  )
  const [request, setRequest] = useState(0)
  const pointed = useRef(null)
  const reveal = useRef(null)
  useEffect(() => {
    if (!compact || !expanded || reveal.current !== expanded) return
    reveal.current = null
    const row = document
      .getElementById('entry-' + expanded)
      ?.closest('.index-entry-group')
    row?.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }, [compact, expanded])
  function preview(item) {
    setSelected(item)
    setRequest((value) => value + 1)
  }
  function toggle(item) {
    if (compact) {
      const next = expanded === item.slug ? null : item.slug
      reveal.current = next
      setExpanded(next)
      history.replaceState({ ...history.state, researchPreview: next }, '')
    }
    preview(item)
  }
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
            {research.map((item) => {
              const open = compact && expanded === item.slug
              return (
                <div className="index-entry-group" key={item.slug}>
                  <div className="index-row">
                    <button
                      type="button"
                      className="preview-toggle"
                      aria-label={
                        (open ? 'Hide ' : 'Preview ') +
                        item.title +
                        ' illustration'
                      }
                      aria-expanded={compact ? open : undefined}
                      aria-controls={
                        open || (!compact && selected === item)
                          ? 'preview-' + item.slug
                          : undefined
                      }
                      onClick={() => toggle(item)}
                    >
                      <img
                        className="entry-thumb"
                        src={item.image}
                        alt=""
                        loading="lazy"
                        style={{
                          viewTransitionName:
                            compact && !open ? 'plate-' + item.slug : undefined,
                        }}
                      />
                      <span aria-hidden="true">
                        {open ? <Minus size={15} /> : <Plus size={15} />}
                      </span>
                    </button>
                    <a
                      id={'entry-' + item.slug}
                      href={'?research=' + item.slug}
                      className={
                        'index-entry' + (selected === item ? ' is-current' : '')
                      }
                      onFocus={() => {
                        if (!compact) preview(item)
                      }}
                      onPointerMove={(event) => {
                        // A stationary pointer after Back must preserve the restored keyboard choice.
                        if (
                          !compact &&
                          event.pointerType !== 'touch' &&
                          (event.movementX || event.movementY) &&
                          (pointed.current !== item.slug || selected !== item)
                        ) {
                          pointed.current = item.slug
                          preview(item)
                        }
                      }}
                      onPointerLeave={() => {
                        pointed.current = null
                      }}
                      onPointerDown={() => setSelected(item)}
                    >
                      <div>
                        <span className="field">{item.field}</span>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                      </div>
                      <ArrowUpRight size={24} strokeWidth={1.4} />
                    </a>
                  </div>
                  {open && <ResearchFigure item={item} />}
                </div>
              )
            })}
          </div>
          {!compact && (
            <ResearchFigure
              key={selected.slug}
              item={selected}
              request={request}
            />
          )}
        </div>
      </div>
    </section>
  )
}
