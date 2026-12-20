import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }

// Keep touch, keyboard, and history on the native document scroller.
export function useSmoothNavigation() {
  useEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const scroll = new Lenis({
        lerp: 0.15,
        smoothWheel: true,
        syncTouch: false,
      })
      scroll.on('scroll', ScrollTrigger.update)
      const tick = (seconds) => scroll.raf(seconds * 1000)
      gsap.ticker.add(tick)

      function navigate(event) {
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
        if (
          !link ||
          link.target ||
          link.hasAttribute('download') ||
          link.classList.contains('skip')
        )
          return
        const url = new URL(link.href)
        if (
          url.origin !== location.origin ||
          url.pathname !== location.pathname ||
          url.search !== location.search ||
          !url.hash
        )
          return
        const target = document.getElementById(url.hash.slice(1))
        if (!target) return

        event.preventDefault()
        if (location.hash !== url.hash) history.pushState(null, '', url.hash)
        if (!target.hasAttribute('tabindex'))
          target.setAttribute('tabindex', '-1')
        target.focus({ preventScroll: true })
        scroll.scrollTo(target, {
          duration: 0.72,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        })
      }
      function restore() {
        // Stop residual wheel inertia before the browser restores history position.
        scroll.scrollTo(window.scrollY, { immediate: true, force: true })
      }
      document.addEventListener('click', navigate)
      window.addEventListener('popstate', restore)
      window.addEventListener('research-navigation', restore)
      return () => {
        document.removeEventListener('click', navigate)
        window.removeEventListener('popstate', restore)
        window.removeEventListener('research-navigation', restore)
        gsap.ticker.remove(tick)
        scroll.destroy()
      }
    })
    return () => media.revert()
  }, [])
}
