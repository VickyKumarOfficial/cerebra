// Runs an engraved scene on a canvas. It draws only while something moves, lowers the
// resolution on slow machines, and redraws the resting frame at full quality.
import { createEngraver } from './engraver.js'

const PIXELS = 2.6e6
const LEVELS = [[1, 2], [1, 1.5], [1, 1], [0.75, 1]]

// "frame" receives the seconds since the last frame and the stage size. It returns { scene, moving }.
export function mountStage(canvas, { theme, tray, frame, still, onReady, onLost }) {
  const engraver = createEngraver(canvas, theme, tray)
  if (!engraver) return null
  let level = 0
  let applied = null
  let request = 0
  let last = 0
  let slow = 0
  let visible = false
  let drawn = false
  const size = { width: 0, height: 0 }

  function apply(next) {
    const { width, height } = size
    const [shrink, sharpness] = LEVELS[next]
    const key = [width, height, devicePixelRatio, next].join()
    if (applied === key) return
    applied = key
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(PIXELS / (width * height))) * shrink
    engraver.resize(width, height, dpr, dpr > 1.3 ? Math.min(sharpness, 1.5) : sharpness)
  }
  function draw(now) {
    request = 0
    if (!size.width || !visible) return
    const gap = last ? now - last : 16
    last = now
    const { scene, moving } = frame(Math.min(gap, 50) / 1000, size)
    const resting = still || !moving
    apply(resting ? 0 : level)
    engraver.render(scene)
    // The still picture stays until there is a frame to replace it.
    if (!drawn) {
      drawn = true
      onReady()
    }
    if (resting) {
      last = 0
      slow = 0
      return
    }
    // Step down after half a second of missed frames.
    // The cap keeps one long gap, such as a tab switch, from counting as slowness.
    slow = gap > 24 ? slow + Math.min(gap, 250) : Math.max(0, slow - gap * 2)
    if (slow > 500 && level < LEVELS.length - 1) {
      level++
      slow = 0
    }
    wake()
  }
  function wake() {
    if (!request && visible) request = requestAnimationFrame(draw)
  }

  const resize = new ResizeObserver(([entry]) => {
    size.width = Math.round(entry.contentRect.width)
    size.height = Math.round(entry.contentRect.height)
    wake()
  })
  resize.observe(canvas)
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    last = 0
    wake()
  }, { rootMargin: '-10% 0px' }) // Rests when only a sliver of the scene is on screen.
  watch.observe(canvas)
  const lost = (event) => {
    event.preventDefault()
    destroy()
    onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)

  function destroy() {
    cancelAnimationFrame(request)
    visible = false
    resize.disconnect()
    watch.disconnect()
    canvas.removeEventListener('webglcontextlost', lost)
  }
  return {
    wake,
    size,
    setTray: engraver.setTray,
    destroy() {
      destroy()
      engraver.destroy()
    },
  }
}
