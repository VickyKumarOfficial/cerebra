// A line of arms that turns towards the pointer. The first one holds the ball.
import { look } from './engraver.js'
import { mountStage } from './stage.js'
import { fingertip, solve } from './world.js'

const COUNT = 9
const FIELD = 0.62

export function playFleet(canvas, { still, onReady, onLost }) {
  const rest = solve(-1.25, 1.2, 0.72, -0.95)
  const arms = Array.from({ length: COUNT }, (_, i) => ({
    q: [...rest],
    grip: i === 0 ? 0 : 1,
    at: [0, -i * 1.9],
  }))
  const aim = [0, 0]
  const history = Array.from({ length: 90 }, () => [0, 0])
  let time = still ? 9 : 0

  function frame(seconds, { width, height }) {
    time += seconds
    history.unshift([aim[0], aim[1]])
    history.length = 90
    let moving = time < 4.2
    arms.forEach((arm, i) => {
      // Each arm copies the one in front a moment later, so a gesture runs down the line.
      const [x, y] = history[i * 6]
      const t = time - 0.4 - i * 0.16
      const bow = t > 0 && t < 1.9 ? Math.sin((t / 1.9) * Math.PI) ** 2 : 0
      const goal = [rest[0] + x * 0.7, rest[1] - y * 0.12 + bow * 0.42, rest[2] - y * 0.28 - bow * 0.1, rest[3] + y * 0.2 + bow * 0.5]
      goal.forEach((g, k) => {
        const d = g - arm.q[k]
        arm.q[k] += still ? d : d * Math.min(1, seconds * 7)
        if (Math.abs(d) > 0.002) moving = true
      })
    })
    const wide = width > 900
    arms.forEach((arm, i) => (arm.at[0] = i * (wide ? 1.02 : 0.6)))
    const aspect = width / height
    const span = wide ? Math.max(3.3, 5.9 / aspect) : Math.max(3.1, 3.7 / aspect)
    const distance = span / (2 * Math.tan(FIELD / 2))
    const target = wide ? [0.1, 1.12, 0] : [0.35, 1.05, 0]
    const azimuth = -0.12
    const rise = 0.13
    const camera = look(
      [target[0] + distance * Math.sin(azimuth) * Math.cos(rise), target[1] + distance * Math.sin(rise), distance * Math.cos(azimuth) * Math.cos(rise)],
      target, FIELD, aspect, [wide ? 0.43 : 0.26, 0],
    )
    const [x, y, z] = fingertip(arms[0].q)
    return { scene: { camera, arms, ball: [x, y, z], pitch: wide ? 5 : 3.9, floor: true }, moving }
  }

  const stage = mountStage(canvas, { theme: 'signal', tray: 40, frame, still, onReady, onLost })
  if (!stage) return null
  function follow(event) {
    if (event.pointerType === 'touch' || still) return
    const box = canvas.getBoundingClientRect()
    aim[0] = ((event.clientX - box.left) / box.width) * 2 - 1
    aim[1] = ((event.clientY - box.top) / box.height) * 2 - 1
    stage.wake()
  }
  const section = canvas.closest('section')
  section.addEventListener('pointermove', follow, { passive: true })
  return {
    destroy() {
      section.removeEventListener('pointermove', follow)
      stage.destroy()
    },
  }
}
