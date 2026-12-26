// Geometry for the engraved arm. Every vertex carries hatch coordinates, so the lines
// drawn by the engraver run along or around the part like a burin would.
import { LINKS, RADIUS, SHOULDER } from './world.js'

const TAU = Math.PI * 2
export const BALL = 2
export const TRAY = 3

export function multiply(a, b) {
  const m = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      m[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return m
}
export const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
export const turnY = (a) => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1])
export const turnZ = (a) => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
const turnX = (a) => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1])

const unit = (v) => {
  const l = Math.hypot(...v) || 1
  return v.map((n) => n / l)
}

let serial = 1
function solid(place, tone) {
  const id = serial++
  const data = []
  const put = (p, n, h) => {
    const x = place[0] * p[0] + place[4] * p[1] + place[8] * p[2] + place[12]
    const y = place[1] * p[0] + place[5] * p[1] + place[9] * p[2] + place[13]
    const z = place[2] * p[0] + place[6] * p[1] + place[10] * p[2] + place[14]
    const nx = place[0] * n[0] + place[4] * n[1] + place[8] * n[2]
    const ny = place[1] * n[0] + place[5] * n[1] + place[9] * n[2]
    const nz = place[2] * n[0] + place[6] * n[1] + place[10] * n[2]
    data.push(x, y, z, nx, ny, nz, h[0], h[1], id, tone)
  }
  return {
    data,
    // Corners go around the face. Each is [position, normal, hatch].
    quad(a, b, c, d) {
      for (const corner of [a, b, c, a, c, d]) put(...corner)
    },
  }
}

// Spin a profile of [radius, height] points around the y axis.
function lathe(profile, place, tone = 0, segments = 56) {
  const out = solid(place, tone)
  const slopes = profile.slice(1).map((p, i) => unit([p[1] - profile[i][1], profile[i][0] - p[0]]))
  const smooth = (i, j) => {
    const a = slopes[i]
    const b = slopes[j]
    return b && a[0] * b[0] + a[1] * b[1] > 0.86 ? unit([a[0] + b[0], a[1] + b[1]]) : a
  }
  let along = 0
  for (let i = 0; i < slopes.length; i++) {
    const [r0, y0] = profile[i]
    const [r1, y1] = profile[i + 1]
    const n0 = smooth(i, i - 1)
    const n1 = smooth(i, i + 1)
    const next = along + Math.hypot(r1 - r0, y1 - y0)
    const wide = Math.max(r0, r1)
    for (let s = 0; s < segments; s++) {
      const point = (r, y, n, k, v) => {
        const a = (k / segments) * TAU
        return [[r * Math.cos(a), y, r * Math.sin(a)], [n[0] * Math.cos(a), n[1], n[0] * Math.sin(a)], [v, a * wide]]
      }
      out.quad(point(r0, y0, n0, s, along), point(r0, y0, n0, s + 1, along), point(r1, y1, n1, s + 1, next), point(r1, y1, n1, s, next))
    }
    along = next
  }
  return out.data
}

// Extrude a plate along a spine of [x, y, half width] points. The faces swell slightly.
function plate(spine, depth, bevel, place, tone = 0, swell = 0.42) {
  const out = solid(place, tone)
  const half = depth / 2
  const rows = spine.map(([x, y, w], i) => {
    const a = spine[Math.max(0, i - 1)]
    const b = spine[Math.min(spine.length - 1, i + 1)]
    const [tx, ty] = unit([b[0] - a[0], b[1] - a[1]])
    return { x, y, w, nx: -ty, ny: tx }
  })
  let run = 0
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i]
    const b = rows[i + 1]
    const next = run + Math.hypot(b.x - a.x, b.y - a.y)
    const at = (row, side, inset, z, n, h) => {
      const w = Math.max(0, row.w - inset) * side
      return [[row.x + row.nx * w, row.y + row.ny * w, z], unit([row.nx * n[0], row.ny * n[0], n[1]]), h]
    }
    for (const face of [1, -1]) {
      const cuts = [-1, -0.5, 0, 0.5, 1]
      for (let k = 0; k < 4; k++) {
        const corner = (row, u, v) => {
          const w = Math.max(0, row.w - bevel) * u
          return [[row.x + row.nx * w, row.y + row.ny * w, face * half], unit([row.nx * u * swell, row.ny * u * swell, face]), [w, v]]
        }
        out.quad(corner(a, cuts[k], run), corner(b, cuts[k], next), corner(b, cuts[k + 1], next), corner(a, cuts[k + 1], run))
      }
      for (const side of [1, -1]) {
        const n = [side * 0.75, face * 0.65]
        out.quad(at(a, side, bevel, face * half, n, [0, run]), at(b, side, bevel, face * half, n, [0, next]),
          at(b, side, 0, face * (half - bevel), n, [bevel, next]), at(a, side, 0, face * (half - bevel), n, [bevel, run]))
      }
    }
    for (const side of [1, -1]) {
      const n = [side, 0]
      const z = half - bevel
      out.quad(at(a, side, 0, z, n, [z, run]), at(b, side, 0, z, n, [z, next]), at(b, side, 0, -z, n, [-z, next]), at(a, side, 0, -z, n, [-z, run]))
    }
    run = next
  }
  for (const [row, away] of [[rows[0], -1], [rows.at(-1), 1]]) {
    const n = [row.ny * away, -row.nx * away, 0]
    const corner = (u, z) => [[row.x + row.nx * row.w * u, row.y + row.ny * row.w * u, z * half], n, [z * half, row.w * u]]
    out.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1))
  }
  return out.data
}

// A smooth curve through every point.
function curve(points, steps) {
  const path = []
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]]
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      path.push(p1.map((_, j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t)))
    }
  }
  path.push(points.at(-1))
  return path
}

function tube(points, radius, place, tone = 0.45) {
  const out = solid(place, tone)
  const path = curve(points, 8)
  let run = 0
  const ring = (i, k) => {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(path.length - 1, i + 1)]
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const side = unit([t[1], -t[0], 0.001])
    const up = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]]
    const angle = (k / 10) * TAU
    const n = side.map((s, j) => s * Math.cos(angle) + up[j] * Math.sin(angle))
    return [path[i].map((p, j) => p + n[j] * radius), n, [run, angle * radius]]
  }
  for (let i = 0; i < path.length - 1; i++) {
    const step = Math.hypot(...path[i].map((p, j) => path[i + 1][j] - p))
    for (let k = 0; k < 10; k++) {
      const a = ring(i, k)
      const b = ring(i, k + 1)
      run += step
      const c = ring(i + 1, k + 1)
      const d = ring(i + 1, k)
      run -= step
      out.quad(a, b, c, d)
    }
    run += step
  }
  return out.data
}

const box = (w, h, d, bevel, place, tone, swell = 0.2) =>
  plate([[-w / 2, 0, h / 2], [0, 0, h / 2], [w / 2, 0, h / 2]], d, bevel, place, tone, swell)

// A tapered link with a round boss at each end.
function link(length, r0, r1, steps = 9) {
  const spine = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    spine.push([-r0 * Math.cos(a), 0, r0 * Math.sin(a)])
  }
  for (let i = 1; i < 6; i++) {
    const t = i / 6
    const waist = 1 - 0.13 * Math.sin(Math.PI * t)
    spine.push([length * t, 0, (r0 + (r1 - r0) * t) * waist])
  }
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    spine.push([length + r1 * Math.sin(a), 0, r1 * Math.cos(a)])
  }
  return spine
}

const facing = (z) => multiply(move(0, 0, z), turnX(z > 0 ? Math.PI / 2 : -Math.PI / 2))

// A machined wheel seen end-on: rim, recess, spokes, hub, nut.
function wheel(r, thick, x, z, tone = 0) {
  const place = multiply(move(x, 0, 0), facing(z))
  const parts = [
    lathe([[r, -thick], [r, 0], [r * 0.95, 0.02], [r * 0.8, 0.02], [r * 0.77, -0.022], [r * 0.46, -0.022], [r * 0.44, 0.012], [r * 0.3, 0.012], [r * 0.28, 0.04], [r * 0.15, 0.04], [r * 0.13, 0.066], [0, 0.066]], place, tone),
  ]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.26
    parts.push(box(r * 0.34, r * 0.1, 0.03, 0.006, multiply(place, multiply(turnX(-Math.PI / 2), multiply(turnZ(a), move(r * 0.615, 0, -0.012)))), 0.1))
  }
  return parts
}

function bolts(count, ring, y, r, place) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU + 0.2
    return lathe([[r, 0], [r, r * 0.7], [r * 0.7, r], [0, r]], multiply(place, move(ring * Math.cos(a), y, ring * Math.sin(a))), 0.12, 10)
  })
}

const merge = (...parts) => new Float32Array(parts.flat(1).flatMap((p) => p))

export function buildModel(tray) {
  serial = 1
  const flat = move(0, 0, 0)
  const alongX = turnZ(-Math.PI / 2)
  const [upper, fore, hand] = LINKS
  const jaw = (side) => {
    // The finger pads meet the ball at the hand's reach, wide enough to clear it when open.
    const spine = [[0.17, 0.075, 0.05], [0.23, 0.13, 0.058], [0.3, 0.176, 0.056], [0.37, 0.2, 0.05], [0.44, 0.205, 0.045], [hand - 0.06, 0.2, 0.04], [hand, RADIUS + 0.024, 0.032], [hand + 0.07, RADIUS - 0.004, 0.022]]
    return curve(spine, 4).map(([x, y, w]) => [x, y * side, w])
  }
  const sphere = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * Math.PI
    return [RADIUS * Math.sin(a), -RADIUS * Math.cos(a)]
  })
  const rings = []
  for (let i = 0; i <= 12; i++) rings.push([tray * (1 - i / 12), 0])

  return {
    top: merge(lathe(rings, flat, TRAY, 128)),
    rim: merge(
      lathe([[tray + 0.1, -0.16], [tray + 0.1, 0.02], [tray + 0.07, 0.05], [tray + 0.02, 0.05], [tray, 0]], flat, 0, 128),
      lathe([[tray + 0.24, -0.34], [tray + 0.24, -0.2], [tray + 0.2, -0.16], [tray + 0.1, -0.16]], flat, 0.08, 128),
    ),
    base: merge(
      lathe([[0.58, 0], [0.58, 0.05], [0.55, 0.075], [0.4, 0.075]], flat, 0),
      ...bolts(10, 0.5, 0.075, 0.026, flat),
      lathe([[0.4, 0.075], [0.4, 0.3], [0.43, 0.32], [0.43, 0.37], [0.41, 0.39], [0.3, 0.39]], flat, 0),
    ),
    turret: merge(
      lathe([[0.39, 0.4], [0.39, 0.46], [0.36, 0.49], [0.31, 0.5], [0.29, 0.66], [0, 0.66]], flat, 0),
      plate([[0, -0.3, 0.235], [0, -0.12, 0.23], [0, 0, 0.22], [0, 0.12, 0.18], [0, 0.18, 0.12], [0, 0.22, 0]], 0.27, 0.02, move(0, SHOULDER, 0), 0.05),
      box(0.34, 0.3, 0.34, 0.02, move(-0.43, 0.66, 0), 0.22),
      box(0.05, 0.24, 0.28, 0.01, move(-0.62, 0.66, 0), 0.3),
      tube([[-0.6, 0.55, 0.05], [-0.74, 0.5, 0.06], [-0.76, 0.3, 0.08], [-0.7, 0.08, 0.1], [-0.82, 0.03, 0.14]], 0.022, flat),
    ),
    upper: merge(
      plate(link(upper, 0.225, 0.17), 0.2, 0.022, flat, 0, 0.62),
      plate([[0.3, 0, 0.1], [0.34, 0, 0.115], [upper - 0.36, 0, 0.09], [upper - 0.32, 0, 0.078]], 0.224, 0.008, flat, 0.14, 0.5),
      ...wheel(0.25, 0.13, 0, 0.24),
      ...wheel(0.25, 0.13, 0, -0.24),
      ...[0.24, upper - 0.25].map((x) => lathe([[0.022, 0], [0.022, 0.014], [0.012, 0.022], [0, 0.022]], multiply(move(x, 0, 0), facing(0.1)), 0.1, 10)),
    ),
    fore: merge(
      ...wheel(0.205, 0.11, 0, 0.2),
      ...wheel(0.205, 0.11, 0, -0.2),
      lathe([[0.19, -0.13], [0.19, 0.13]], turnX(Math.PI / 2), 0.05),
      box(0.36, 0.27, 0.23, 0.03, move(0.13, 0.03, 0), 0, 0.6),
      lathe([[0.1, -0.44], [0.1, -0.2], [0.115, -0.18], [0.115, -0.1]], alongX, 0.14),
      lathe([[0, -0.46], [0.085, -0.46], [0.1, -0.44]], alongX, 0.14),
      lathe([[0.175, 0.29], [0.175, 0.35], [0.15, 0.37]], alongX, 0),
      ...bolts(8, 0.15, 0.352, 0.018, alongX),
      lathe([[0.14, 0.36], [0.118, 0.76], [0.13, 0.775], [0.13, 0.82], [0.1, 0.835]], alongX, 0),
      plate(link(0.24, 0.115, 0.125), 0.15, 0.015, move(fore - 0.24, 0, 0), 0, 0.6),
      tube([[-0.06, 0.2, 0.06], [0.0, 0.31, 0.05], [0.18, 0.33, 0.03], [0.4, 0.24, 0.02], [0.66, 0.2, 0.03], [0.86, 0.23, 0.05], [fore, 0.13, 0.07]], 0.019, flat),
      box(0.3, 0.07, 0.07, 0.02, move(0.3, 0.215, 0.03), 0.42),
    ),
    hand: merge(
      ...wheel(0.128, 0.07, 0, 0.135),
      ...wheel(0.128, 0.07, 0, -0.135),
      lathe([[0.085, 0.04], [0.085, 0.13], [0.105, 0.14], [0.105, 0.19], [0.07, 0.2], [0, 0.2]], alongX, 0),
      box(0.1, 0.26, 0.15, 0.02, move(0.2, 0, 0), 0.08),
    ),
    jaws: [1, -1].map((side) =>
      merge(
        plate(jaw(side), 0.11, 0.012, flat, 0, 0.5),
        plate(curve([[hand - 0.09, (RADIUS + 0.004) * side, 0.012], [hand, RADIUS * side, 0.012], [hand + 0.06, (RADIUS - 0.014) * side, 0.01]], 3), 0.125, 0.004, flat, 0.5, 0.2),
        ...[[0.225, 0.13], [0.37, 0.2]].map(([x, y]) => lathe([[0.03, 0], [0.03, 0.02], [0.014, 0.03], [0, 0.03]], multiply(move(x, y * side, 0), facing(0.055)), 0.1, 12)),
      ),
    ),
    ball: merge(lathe(sphere, multiply(turnZ(0.5), turnX(0.35)), BALL, 48)),
  }
}

// World matrices for each moving part, given joint angles and how far the fingers are open.
export function pose(q, grip, place = move(0, 0, 0)) {
  const [upper, fore] = LINKS
  const turret = multiply(place, turnY(q[0]))
  const arm = multiply(turret, multiply(move(0, SHOULDER, 0), turnZ(q[1])))
  const elbow = multiply(arm, multiply(move(upper, 0, 0), turnZ(q[2])))
  const hand = multiply(elbow, multiply(move(fore, 0, 0), turnZ(q[3])))
  const spread = grip * 0.3
  const jaw = (side) => multiply(hand, multiply(move(0.2, side * 0.08, 0), multiply(turnZ(side * spread), move(-0.2, -side * 0.08, 0))))
  return { base: place, turret, upper: arm, fore: elbow, hand, jaws: [jaw(1), jaw(-1)] }
}
