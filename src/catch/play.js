// The catch study: a world, a camera and a pointer, drawn by the engraver.
import { look } from './engraver.js'
import { mountStage } from './stage.js'
import { createWorld, RADIUS } from './world.js'

export function playCatch(canvas, handle, { still, onResult, onReady, onLost }) {
  const world = createWorld({ seed: (Math.random() * 1e9) | 0 })
  let camera
  let shown = 0
  let memory = null // the last forecast, kept while it fades
  let fade = 0
  let trail = []
  let outcome = null
  let demonstrated = still
  const drift = [0, 0]
  const aim = [0, 0]

  function frameCamera({ width, height }) {
    const wide = width > 900
    const tray = wide ? 2.2 : 1.75
    if (tray !== world.tray) {
      stage.setTray(tray)
      world.reset(tray)
    }
    // Keep the whole arm in frame on a tall screen and let the tray run off the edge on a wide one.
    const span = wide ? Math.max(3.3, 5.7 / (width / height)) : Math.max(3.5, 3.45 / (width / height))
    const distance = span / (2 * Math.tan(0.13))
    const azimuth = 0.3 + drift[0] * 0.07
    const height0 = 0.24 - drift[1] * 0.03
    const target = [0, wide ? 0.98 : 1.02, 0]
    camera = look(
      [
        distance * Math.sin(azimuth) * Math.cos(height0),
        distance * Math.sin(height0) + target[1],
        distance * Math.cos(azimuth) * Math.cos(height0),
      ],
      target, 0.26, width / height, [wide ? 0.42 : 0, 0],
    )
  }

  const ring = ([x, y, z]) => Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2
    return [0, 1, 2].map((k) => [x, y, z][k] + RADIUS * (camera.right[k] * Math.cos(a) + camera.up[k] * Math.sin(a)))
  })

  function traces() {
    const out = []
    if (memory && fade > 0) {
      for (const f of memory.futures)
        out.push({ points: f.path.filter((_, i) => i % 2 === 0), width: 0.9, color: 'line', alpha: fade * Math.min(0.75, 0.12 + f.weight * 5), fade: true })
      // Stroboscopic outlines of the ball along the path the arm believes in.
      memory.mean.forEach((point, k) => {
        if (k % 2 === 0 && memory.at > k * 0.05 + 0.06) out.push({ points: ring(point), width: 1, color: 'spot', alpha: fade * 0.75 })
      })
      out.push({ points: ring(memory.point), width: 1.8, color: 'spot', alpha: fade })
    }
    if (still && trail.length) {
      out.push({ points: trail, width: 1.2, color: 'line', alpha: 0.9 })
      trail.filter((_, i) => i % 7 === 0).forEach((p) => out.push({ points: ring(p), width: 1, color: 'spot', alpha: 0.85 }))
    }
    return out
  }

  function frame(seconds, size) {
    const { ball } = world
    shown = still ? 1 : Math.min(1, shown + seconds / 1.1)
    if (!still) {
      if (!demonstrated && shown === 1) {
        demonstrated = true
        world.toss()
      }
      for (const i of [0, 1]) drift[i] += (aim[i] - drift[i]) * Math.min(1, seconds * 5)
      world.step(seconds)
    }
    frameCamera(size)
    if (world.plan) {
      memory = { futures: world.futures, mean: world.plan.mean, point: world.plan.point, goal: world.plan.goal, at: world.plan.at - world.time }
      fade = 1
    } else if (!still) fade = Math.max(0, fade - seconds / 0.28)
    if (world.took !== outcome) {
      outcome = world.took
      if (outcome) onResult({ grabs: world.grabs, seconds: outcome })
    }

    // Keep the invisible handle on the ball so it can be grabbed anywhere, including in flight.
    const m = camera.matrix
    const w = m[3] * ball.x + m[7] * ball.y + m[11] * ball.z + m[15]
    const sx = ((m[0] * ball.x + m[4] * ball.y + m[8] * ball.z + m[12]) / w + 1) / 2
    const sy = (1 - (m[1] * ball.x + m[5] * ball.y + m[9] * ball.z + m[13]) / w) / 2
    handle.style.transform = `translate(${sx * size.width}px, ${sy * size.height}px) translate(-50%, -50%)`

    const scene = {
      camera,
      arms: [{ q: world.q, grip: world.grip }],
      ball: [ball.x, ball.y, ball.z],
      ghost: memory?.goal,
      ghostAlpha: fade * 0.95,
      traces: traces(),
      pitch: size.width > 900 ? 5 : 3.9,
      cut: 1 - Math.pow(1 - shown, 3),
    }
    const settled = Math.abs(aim[0] - drift[0]) + Math.abs(aim[1] - drift[1]) < 0.002
    return { scene, moving: shown < 1 || !demonstrated || fade > 0 || world.moving() || !settled }
  }

  const stage = mountStage(canvas, { theme: 'night', tray: world.tray, frame, still, onReady, onLost })
  if (!stage) return null

  // Where the pointer's ray crosses the upright plane that faces the camera through the ball.
  function pointed(event) {
    const box = canvas.getBoundingClientRect()
    const nx = ((event.clientX - box.left) / box.width) * 2 - 1
    const ny = 1 - ((event.clientY - box.top) / box.height) * 2
    const { matrix: m, eye, back } = camera
    // Solve the two projection rows and the plane for x, y, z.
    const rows = [
      [m[0] - nx * m[3], m[4] - nx * m[7], m[8] - nx * m[11], nx * m[15] - m[12]],
      [m[1] - ny * m[3], m[5] - ny * m[7], m[9] - ny * m[11], ny * m[15] - m[13]],
      [back[0], 0, back[2], back[0] * depth[0] + back[2] * depth[1]],
    ]
    for (let i = 0; i < 3; i++) {
      const p = rows.slice(i).reduce((best, row, j) => (Math.abs(row[i]) > Math.abs(rows[best][i]) ? j + i : best), i)
      ;[rows[i], rows[p]] = [rows[p], rows[i]]
      for (let j = 0; j < 3; j++) {
        if (j === i) continue
        const k = rows[j][i] / rows[i][i]
        for (let c = i; c < 4; c++) rows[j][c] -= k * rows[i][c]
      }
    }
    const point = rows.map((row, i) => row[3] / row[i])
    return point.every(Number.isFinite) ? point : eye
  }

  let depth = [0, 0]
  let samples = null
  function grab(event) {
    if (event.button || still) return
    event.preventDefault()
    handle.setPointerCapture(event.pointerId)
    demonstrated = true
    depth = [world.ball.x, world.ball.z]
    samples = [{ p: [world.ball.x, world.ball.y, world.ball.z], t: event.timeStamp, x: event.clientX, y: event.clientY }]
    world.hold(...samples[0].p)
    onResult(null)
    handle.dataset.held = ''
    stage.wake()
  }
  function drag(event) {
    if (!samples) return
    const p = pointed(event)
    samples.push({ p, t: event.timeStamp, x: event.clientX, y: event.clientY })
    world.hold(...p)
    stage.wake()
  }
  function drop(event) {
    if (!samples) return
    delete handle.dataset.held
    const [first, end] = [samples[0], samples.at(-1)]
    const start = samples.find((s) => end.t - s.t < 90) || end
    const span = (end.t - start.t) / 1000
    const still = samples.length < 3 || Math.hypot(end.x - first.x, end.y - first.y) < 6
    samples = null
    if (event.type === 'pointercancel') world.release(0, 0, 0)
    // A tap lobs the ball. A drag throws it with the pointer's own speed.
    else if (still) world.toss()
    else if (event.timeStamp - end.t > 90 || span <= 0) world.release(0, 0, 0)
    else world.release(...[0, 1, 2].map((i) => ((end.p[i] - start.p[i]) / span) * 0.55))
    stage.wake()
  }
  function follow(event) {
    if (event.pointerType === 'touch' || still) return
    const box = canvas.getBoundingClientRect()
    aim[0] = ((event.clientX - box.left) / box.width) * 2 - 1
    aim[1] = ((event.clientY - box.top) / box.height) * 2 - 1
    world.watch = [-aim[0] * 0.35, -aim[1] * 0.3]
    stage.wake()
  }
  const section = canvas.closest('section')
  section.addEventListener('pointermove', follow, { passive: true })
  handle.addEventListener('pointerdown', grab)
  handle.addEventListener('pointermove', drag)
  handle.addEventListener('pointerup', drop)
  handle.addEventListener('pointercancel', drop)

  return {
    throw() {
      demonstrated = true
      if (world.phase !== 'rest') world.reset()
      world.toss()
      if (still) {
        // Without motion, work out the whole throw and print it as one exposure.
        trail = []
        memory = null
        while (world.phase === 'free') {
          trail.push([world.ball.x, world.ball.y, world.ball.z])
          world.step(1 / 60)
        }
        fade = 0
      }
      stage.wake()
    },
    setPredicts(value) {
      world.predicts = value
      if (!value) world.futures = []
      stage.wake()
    },
    destroy() {
      section.removeEventListener('pointermove', follow)
      handle.removeEventListener('pointerdown', grab)
      handle.removeEventListener('pointermove', drag)
      handle.removeEventListener('pointerup', drop)
      handle.removeEventListener('pointercancel', drop)
      stage.destroy()
    },
  }
}
