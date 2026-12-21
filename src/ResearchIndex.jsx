import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { studySources } from './studyImages'
import { ArrowDown, ArrowUpRight, Minus, Plus } from 'lucide-react'
import { research } from './research'
import { researchPath } from './seo'
import { useMediaQuery, useVisibleElement } from './motion'

function ResearchFigure({ item, request = 0 }) {
  const plate = useRef(null)
  const player = useRef(null)
  const lastRequest = useRef(request)
  const visible = useVisibleElement(plate)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [pictured, setPictured] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = player.current
    if (!visible || reduced || failed || !request) {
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
        className="index-plate"
        href={researchPath(item)}
        aria-label={'Read ' + item.title}
        style={{ viewTransitionName: 'plate-' + item.slug }}
      >
        <img
          className="visible-plate"
          src={item.image}
          srcSet={studySources(item.image, 1200)}
          sizes="(max-width: 700px) 90vw, min(740px, 44vw)"
          alt={pictured ? item.filmCaption : item.alt}
          loading="lazy"
          width="1200"
          height="729"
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
      </a>
    </figure>
  )
}

export default function Research() {
  const compact = useMediaQuery('(max-width: 700px)')
  const [selected, setSelected] = useState(research[0])
  const [expanded, setExpanded] = useState(research[0].slug)
  // History can differ from the HTML served on a reload. Restore after hydration.
  useLayoutEffect(() => {
    const state = history.state
    const entry = research.find((item) => item.slug === state?.researchEntry)
    if (entry) setSelected(entry)
    if (state?.researchPreview !== undefined) setExpanded(state.researchPreview)
  }, [])
  const [request, setRequest] = useState(0)
  const [description, setDescription] = useState(null)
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
    setDescription(compact ? null : item.slug)
    if (compact) {
      const next = expanded === item.slug ? null : item.slug
      reveal.current = next
      setExpanded(next)
      history.replaceState({ ...history.state, researchPreview: next }, '')
    }
    preview(item)
  }
  function closeDescription(slug) {
    setDescription((current) => (current === slug ? null : current))
  }
  return (
    <section
      className="section index-section"
      id="research"
      aria-labelledby="research-title"
    >
      <div className="wrap">
        <div className="index-heading">
          <h2 id="research-title">Research <em>index.</em></h2>
          <p>
            We study how robots combine what they see with what they feel,
            and how they use that knowledge to act.
          </p>
        </div>
        <div className="index-spread">
          <div className="index-entries">
            {research.map((item) => {
              const open = compact && expanded === item.slug
              const showDescription = description ? description === item.slug : open
              return (
                <div className="index-entry-group" key={item.slug}>
                  <div
                    className="index-row"
                    data-description-open={showDescription || undefined}
                  >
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
                        src={item.image.replace('.webp', '-thumb.webp')}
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
                      href={researchPath(item)}
                      aria-labelledby={'title-' + item.slug}
                      aria-describedby={'description-' + item.slug}
                      className={
                        'index-entry' + (selected === item ? ' is-current' : '')
                      }
                      onFocus={() => {
                        setDescription(item.slug)
                        if (!compact) preview(item)
                      }}
                      onBlur={() => closeDescription(item.slug)}
                      onPointerMove={(event) => {
                        // A stationary pointer after Back must preserve the restored keyboard choice.
                        if (
                          event.pointerType === 'touch' ||
                          !(event.movementX || event.movementY)
                        ) return
                        if (description !== item.slug) setDescription(item.slug)
                        if (
                          !compact &&
                          (pointed.current !== item.slug || selected !== item)
                        ) {
                          pointed.current = item.slug
                          preview(item)
                        }
                      }}
                      onPointerLeave={() => {
                        pointed.current = null
                        closeDescription(item.slug)
                      }}
                      onPointerDown={() => setSelected(item)}
                    >
                      <div>
                        <span className="field">{item.field}</span>
                        <h3 id={'title-' + item.slug}>{item.title}</h3>
                        <div className="entry-description">
                          <p id={'description-' + item.slug}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight size={24} strokeWidth={1.4} />
                    </a>
                  </div>
                  {open && <ResearchFigure item={item} request={request} />}
                </div>
              )
            })}
            <a className="touch-link" href="#touch">
              <img src="/art/small/marble-grip.webp" alt="" width="108" height="97" loading="lazy" />
              How a robot feels a marble
              <ArrowDown size={17} />
            </a>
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
