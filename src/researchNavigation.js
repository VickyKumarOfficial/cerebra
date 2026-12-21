import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { research } from './research'

function readSlug(pathname) {
  return pathname.match(/^\/research\/([^/]+)/)?.[1] || null
}

// Regular links still work on refresh, in a new tab, and without transition support.
export function useResearchNavigation(path) {
  const [slug, setSlug] = useState(() => readSlug(path))
  const route = useRef(slug)
  useEffect(() => {
    if (path !== '/' && !path.startsWith('/research/')) return
    let pending
    let revision = 0

    function render(url, restore) {
      const nextSlug = readSlug(url.pathname)
      route.current = nextSlug
      const request = ++revision
      pending?.skipTransition()
      async function update() {
        if (request !== revision) return
        flushSync(() => setSlug(nextSlug))
        const entry = history.state?.researchEntry
        const selectedLink = entry && document.getElementById('entry-' + entry)
        const anchor = document.getElementById(url.hash.slice(1))
        const offset =
          restore && typeof history.state?.readingY === 'number'
            ? history.state.readingY
            : anchor
              ? window.scrollY + anchor.getBoundingClientRect().top - 12
              : 0
        window.dispatchEvent(new Event('research-navigation'))
        window.scrollTo({ top: Math.max(0, offset), behavior: 'instant' })
        const focus =
          !nextSlug && selectedLink
            ? selectedLink
            : document.getElementById('main')
        focus?.focus({ preventScroll: true })
        const plate =
          document.querySelector('.brief-plate img') ||
          (matchMedia('(max-width:700px)').matches
            ? selectedLink
                ?.closest('.index-entry-group')
                ?.querySelector('.visible-plate') ||
              selectedLink
                ?.closest('.index-entry-group')
                ?.querySelector('.entry-thumb')
            : document.querySelector('.visible-plate'))
        if (plate) {
          try {
            await plate.decode()
          } catch {
            /* Text stays available if a plate fails to load. */
          }
        }
      }
      if (
        document.startViewTransition &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        pending = document.startViewTransition(update)
        pending.ready.catch(() => {}) // Rapid Back/Forward can skip an in-flight transition.
      } else {
        void update()
      }
    }

    function follow(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return
      const link = event.target.closest?.('a[href]')
      if (!link || link.target || link.hasAttribute('download')) return
      const url = new URL(link.href)
      if (url.origin !== location.origin || (url.pathname !== '/' && !url.pathname.startsWith('/research/')))
        return
      const next = readSlug(url.pathname)
      if (
        next === route.current ||
        (next && !research.some((item) => item.slug === next))
      )
        return
      event.preventDefault()
      const entry = link.closest('.index-entry,.index-plate') ? next : undefined
      history.replaceState(
        { ...history.state, readingY: window.scrollY, researchEntry: entry },
        '',
      )
      const returning =
        !next && url.hash === '#research' ? route.current : undefined
      history.pushState({ researchEntry: returning }, '', url)
      render(url, false)
    }
    function back() {
      const url = new URL(location.href)
      if (readSlug(url.pathname) !== route.current) render(url, true)
    }
    document.addEventListener('click', follow)
    window.addEventListener('popstate', back)
    return () => {
      revision++
      pending?.skipTransition()
      document.removeEventListener('click', follow)
      window.removeEventListener('popstate', back)
    }
  }, [path])
  return slug
}
