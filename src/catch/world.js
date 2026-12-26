// The physics, belief and planning behind the catch study. No DOM and no rendering,
// so scripts/check_catch.mjs can run thousands of throws in Node.

export const RADIUS = 0.17
export const SHOULDER = 0.86
export const LINKS = [1.18, 1.06, 0.56]
const GRAVITY = 5.4
const COLUMN = 0.66
const STEP = 1 / 120
// The homepage copy quotes DELAY, FINGER_TIME and FUTURES. scripts/check_catch.mjs keeps them in step.
export const FINGER_TIME = 0.13
const CAPTURE = 0.13
export const DELAY = 0.08 // both controllers see the ball this many seconds late
const COMMIT = 0.4
export const FUTURES = 28
const HORIZON = 2.2
const PITCHES = [-1.571, -1.2, -0.85, -0.5, -0.15, 0.2]
const SPEED = [3.4, 2.7, 3.6, 6]
const ACCEL = [16, 13, 17, 40]

export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One step of a bouncing, rolling ball inside a round tray with the arm's column in the middle.
function advance(b, dt, bounce, drag, tray) {
  b.vy -= GRAVITY * dt
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.z += b.vz * dt
  if (b.y <= RADIUS) {
    b.y = RADIUS
    if (b.vy < -0.42) {
      b.vy *= -bounce
      b.vx *= 0.96
      b.vz *= 0.96
    } else {
      b.vy = 0
      const speed = Math.hypot(b.vx, b.vz)
      const slower = speed ? Math.max(0, speed - drag * dt) / speed : 0
      b.vx *= slower
      b.vz *= slower
    }
  }
  const out = Math.hypot(b.x, b.z)
  const rim = tray - RADIUS
  const limit = out > rim ? rim : b.y < SHOULDER && out < COLUMN ? COLUMN : 0
  if (limit) {
    const nx = b.x / (out || 1)
    const nz = b.z / (out || 1)
    b.x = nx * limit
    b.z = nz * limit
    const radial = b.vx * nx + b.vz * nz
    if (limit === rim ? radial > 0 : radial < 0) {
      b.vx -= 1.65 * radial * nx
      b.vz -= 1.65 * radial * nz
    }
  }
}

// Joint angles that put the point between the fingers at (x, y, z), or null out of reach.
export function solve(x, y, z, pitch) {
  const [upper, fore, hand] = LINKS
  const wx = Math.hypot(x, z) - hand * Math.cos(pitch)
  const wy = y - hand * Math.sin(pitch) - SHOULDER
  const d2 = wx * wx + wy * wy
  const cos = (d2 - upper * upper - fore * fore) / (2 * upper * fore)
  if (cos > 0.995 || cos < -0.86 || wx < 0.12) return null
  const bend = Math.acos(cos)
  const shoulder = Math.atan2(wy, wx) + Math.atan2(fore * Math.sin(bend), upper + fore * cos)
  if (shoulder > 2.3 || shoulder < -0.2) return null
  return [Math.atan2(-z, x), shoulder, -bend, pitch - shoulder + bend]
}

export function fingertip(q) {
  const [upper, fore, hand] = LINKS
  const a = q[1]
  const b = a + q[2]
  const c = b + q[3]
  const out = upper * Math.cos(a) + fore * Math.cos(b) + hand * Math.cos(c)
  return [
    out * Math.cos(q[0]),
    SHOULDER + upper * Math.sin(a) + fore * Math.sin(b) + hand * Math.sin(c),
    -out * Math.sin(q[0]),
  ]
}

const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))

function travel(from, to) {
  let longest = 0
  for (let i = 0; i < 4; i++) {
    const d = Math.abs(i ? to[i] - from[i] : wrap(to[i] - from[i]))
    const ramp = (SPEED[i] * SPEED[i]) / ACCEL[i]
    const time = d < ramp ? 2 * Math.sqrt(d / ACCEL[i]) : d / SPEED[i] + SPEED[i] / ACCEL[i]
    if (time > longest) longest = time
  }
  return longest
}

export function createWorld({ tray = 2.2, seed = 7 } = {}) {
  const rand = random(seed)
  const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(6.2832 * rand())
  const home = () => {
    const out = Math.min(1.72, world.tray - 0.42)
    return [out * 0.86, RADIUS, out * 0.51]
  }
  const ready = () => {
    const [x, , z] = home()
    return solve(x * 0.8, 1.15, z * 0.8, -1.2)
  }
  const world = {
    tray,
    time: 0,
    predicts: true,
    phase: 'rest', // rest, held, free, carry
    ball: { x: 0, y: RADIUS, z: 0, vx: 0, vy: 0, vz: 0 },
    q: [0, 0, 0, 0],
    qd: [0, 0, 0, 0],
    grip: 1, // 1 is open and 0 is closed on the ball
    futures: [],
    plan: null,
    watch: null, // a point the resting arm turns towards
    throws: 0,
    firstTry: 0,
    grabs: 0, // times the fingers have closed since the last throw
    took: null, // seconds from the throw to the catch
  }
  let truth = { bounce: 0.72, drag: 0.5 }
  let closing = 0
  let nextLook = 0
  let route = []
  let since = 0
  let thrown = 0
  let frames = []

  function reset(size = world.tray) {
    world.tray = size
    const [x, y, z] = home()
    Object.assign(world.ball, { x, y, z, vx: 0, vy: 0, vz: 0 })
    world.q = ready()
    world.qd = [0, 0, 0, 0]
    world.grip = 1
    world.phase = 'rest'
    world.futures = []
    world.plan = null
    route = []
    closing = 0
  }

  // Each future carries its own guess about how bouncy and how draggy the ball is.
  function imagine() {
    world.futures = Array.from({ length: FUTURES }, () => ({
      bounce: 0.72 + 0.055 * normal(),
      drag: 0.5 * Math.exp(0.28 * normal()),
      weight: 1 / FUTURES,
      path: [],
    }))
  }

  // Compare what each future expected with where the ball really is. Trust the close ones.
  function look() {
    const { futures } = world
    const ball = frames[0]
    const seen = Math.round((ball.t - since) * 60)
    let total = 0
    for (const f of futures) {
      const guess = f.path[seen]
      if (guess) {
        const miss = (guess[0] - ball.x) ** 2 + (guess[1] - ball.y) ** 2 + (guess[2] - ball.z) ** 2
        f.weight *= Math.exp(-miss / 0.0032) + 1e-4
      }
      total += f.weight
    }
    let spread = 0
    for (const f of futures) {
      f.weight /= total
      spread += f.weight * f.weight
    }
    if (1 / spread < FUTURES / 3) {
      // Too few futures left standing. Breed new ones near the survivors.
      const old = futures.map((f) => ({ ...f }))
      let i = 0
      let sum = old[0].weight
      futures.forEach((f, k) => {
        while (sum < (k + 0.5) / FUTURES && i < FUTURES - 1) sum += old[++i].weight
        f.bounce = old[i].bounce + 0.012 * normal()
        f.drag = old[i].drag * Math.exp(0.06 * normal())
        f.weight = 1 / FUTURES
      })
    }
    since = ball.t
    const steps = (HORIZON + DELAY) * 60
    for (const f of futures) {
      const b = { ...ball }
      f.path = [[b.x, b.y, b.z]]
      for (let s = 0; s < steps; s++) {
        advance(b, STEP, f.bounce, f.drag, world.tray)
        advance(b, STEP, f.bounce, f.drag, world.tray)
        f.path.push([b.x, b.y, b.z])
      }
    }
  }

  // The expected ball position at one moment, and how much the futures disagree about it.
  function expect(at) {
    const s = Math.max(0, Math.round((at - since) * 60))
    const m = [0, 0, 0]
    let doubt = 0
    for (const f of world.futures) for (let i = 0; i < 3; i++) m[i] += f.weight * f.path[s][i]
    for (const f of world.futures) doubt += f.weight * Math.hypot(f.path[s][0] - m[0], f.path[s][1] - m[1], f.path[s][2] - m[2])
    return [...m, doubt]
  }

  // Try moments along the expected path. Prefer places where the futures agree and the hand arrives early.
  function choose() {
    const { q, plan } = world
    const mean = []
    for (let t = 0; t < HORIZON - 0.05; t += 0.05) mean.push(expect(world.time + t))
    if (plan && plan.at - world.time < COMMIT) {
      // Too late to change the meeting time. Keep correcting the meeting point.
      const [x, y, z, doubt] = expect(plan.at)
      return { ...plan, goal: solve(x, y, z, plan.pitch) || plan.goal, point: [x, y, z], doubt, mean }
    }
    let best = null
    for (let k = 5; k < mean.length; k++) {
      const [x, y, z, doubt] = mean[k]
      const before = mean[k - 1]
      const v = [x - before[0], y - before[1], z - before[2]]
      const speed = Math.hypot(...v)
      const wait = k * 0.05
      const out = Math.hypot(x, z)
      for (const pitch of PITCHES) {
        if (y < 0.42 && pitch > -0.8) continue
        const goal = solve(x, y, z, pitch)
        if (!goal) continue
        const need = travel(q, goal)
        if (need > wait - 0.04) continue
        const inward = (v[0] * x + v[2] * z) / (out || 1)
        const facing = speed > 0.004 ? 1 + (inward * Math.cos(pitch) + v[1] * Math.sin(pitch)) / speed : 1
        let cost = 7 * doubt + 0.5 * wait + 0.22 * facing + 0.3 * need + 3 * speed
        if (world.plan) cost += 0.5 * Math.min(1, Math.abs(world.time + wait - world.plan.at)) + 0.08 * Math.abs(pitch - world.plan.pitch)
        if (!best || cost < best.cost) best = { cost, at: world.time + wait, pitch, goal, point: [x, y, z], doubt }
      }
    }
    if (best) best.mean = mean
    return best
  }

  function aim(goal, dt) {
    let error = 0
    for (let i = 0; i < 4; i++) {
      const d = i ? goal[i] - world.q[i] : wrap(goal[i] - world.q[i])
      error = Math.max(error, Math.abs(d))
      const want = Math.sign(d) * Math.min(SPEED[i], Math.sqrt(1.7 * ACCEL[i] * Math.abs(d)), Math.abs(d) / dt)
      world.qd[i] += Math.max(-ACCEL[i] * dt, Math.min(ACCEL[i] * dt, want - world.qd[i]))
      world.q[i] += world.qd[i] * dt
    }
    return error
  }

  const gap = (b) => {
    const [x, y, z] = fingertip(world.q)
    return Math.hypot(x - b.x, y - b.y, z - b.z)
  }

  function capture() {
    world.took = world.time - thrown
    if (world.grabs === 1) world.firstTry++
    world.phase = 'carry'
    world.plan = null
    world.futures = []
    const [x, y, z] = home()
    const now = fingertip(world.q)
    const lift = solve(now[0] * 0.86, Math.max(1.15, now[1]), now[2] * 0.86, -1.0)
    route = [lift, solve(x, 0.75, z, -1.45), solve(x, y + 0.015, z, -1.5), 'release', solve(x * 0.95, 0.8, z * 0.95, -1.4), ready()].filter(Boolean)
  }

  function tick(dt) {
    const { ball } = world
    world.time += dt
    if (world.phase === 'rest' || world.phase === 'held') {
      let goal = ready()
      const w = world.watch
      if (w && world.phase === 'rest') {
        goal = [goal[0] + w[0], goal[1] + w[1] * 0.5, goal[2] - w[1] * 0.35, goal[3] - w[1] * 0.5]
      }
      if (world.phase === 'held') {
        // Keep a polite distance while the visitor has the ball.
        const away = Math.hypot(ball.x, ball.z) || 1
        const near = Math.max(0.75, Math.min(1.35, away * 0.62))
        goal = solve((ball.x / away) * near, Math.min(1.9, Math.max(1.15, ball.y + 0.45)), (ball.z / away) * near, -0.7) || goal
      }
      aim(goal, dt)
      world.grip = Math.min(1, world.grip + dt / FINGER_TIME)
      return
    }
    if (world.phase === 'carry') {
      if (route[0] === 'release') {
        world.grip = Math.min(1, world.grip + dt / 0.22)
        if (world.grip >= 1) route.shift()
      } else if (route.length) {
        const close = route.length === 3 || route.length === 4 ? 0.012 : 0.09
        if (aim(route[0], dt) < close) route.shift()
      } else world.phase = 'rest'
      const holding = route.includes('release')
      if (holding) {
        const [x, y, z] = fingertip(world.q)
        Object.assign(ball, { x, y: Math.max(RADIUS, y), z, vx: 0, vy: 0, vz: 0 })
        if (route[0] !== 'release') world.grip = Math.max(0, world.grip - dt / FINGER_TIME)
      } else ball.y = RADIUS
      return
    }

    advance(ball, dt, truth.bounce, truth.drag, world.tray)
    frames.push({ ...ball, t: world.time })
    while (frames.length > 1 && frames[1].t <= world.time - DELAY) frames.shift()
    const seen = frames[0]
    if (world.predicts) {
      if (world.time >= nextLook) {
        nextLook = world.time + 0.05
        look()
        world.plan = choose()
      }
      if (world.plan) aim(world.plan.goal, dt)
    } else {
      // Reacting means going to where the latest frame says the ball is.
      world.plan = null
      const goal = solve(seen.x, seen.y, seen.z, seen.y > 0.8 ? -0.5 : -1.3) || solve(seen.x * 0.7, 1, seen.z * 0.7, -1)
      if (goal) aim(goal, dt)
    }
    if (closing > 0) {
      closing -= dt
      world.grip = Math.max(0, closing / FINGER_TIME)
      if (closing <= 0) {
        if (gap(ball) < CAPTURE) capture()
        else {
          closing = -0.16
          world.plan = null
        }
      }
    } else if (closing < 0) {
      closing = Math.min(0, closing + dt)
      world.grip = Math.min(1, 1 + closing / 0.16)
    } else {
      world.grip = 1
      // Fingers take time to shut. A forecast can start them early. A reaction cannot.
      const due = world.predicts ? world.plan && world.plan.at - world.time <= FINGER_TIME : gap(seen) < CAPTURE
      if (due) {
        closing = FINGER_TIME
        world.grabs++
      }
    }
  }

  let debt = 0
  reset(tray)
  return Object.assign(world, {
    reset,
    step(seconds) {
      debt += Math.min(seconds, 0.05)
      while (debt >= STEP) {
        tick(STEP)
        debt -= STEP
      }
    },
    hold(x, y, z) {
      const limit = world.tray - RADIUS
      const out = Math.hypot(x, z)
      const k = out > limit ? limit / out : out < COLUMN && y < 1 ? COLUMN / (out || 1) : 1
      Object.assign(world.ball, { x: x * k, y: Math.min(3, Math.max(RADIUS, y)), z: z * k, vx: 0, vy: 0, vz: 0 })
      world.phase = 'held'
      world.plan = null
      world.futures = []
      route = []
      closing = 0
    },
    release(vx, vy, vz) {
      const speed = Math.hypot(vx, vy, vz)
      const k = speed > 5 ? 5 / speed : 1
      Object.assign(world.ball, { vx: vx * k, vy: vy * k, vz: vz * k })
      truth = { bounce: 0.72 + 0.05 * normal(), drag: 0.5 * Math.exp(0.25 * normal()) }
      world.phase = 'free'
      world.took = null
      world.grabs = 0
      world.throws++
      thrown = world.time
      closing = 0
      nextLook = world.time
      since = world.time
      frames = [{ ...world.ball, t: world.time }]
      imagine()
    },
    // A lob from the ball's resting place across the front of the arm.
    toss() {
      const { ball } = world
      const side = ball.x > 0 ? -1 : 1
      const reach = Math.min(1.75, world.tray - 0.35)
      const angle = 0.3 + 0.75 * rand()
      const flight = 1.0 + 0.3 * rand()
      const tx = side * reach * Math.cos(angle)
      const tz = reach * Math.sin(angle)
      this.release((tx - ball.x) / flight, (GRAVITY * flight) / 2, (tz - ball.z) / flight)
    },
    moving: () => world.phase !== 'rest' || world.qd.some((v) => Math.abs(v) > 0.002),
  })
}
