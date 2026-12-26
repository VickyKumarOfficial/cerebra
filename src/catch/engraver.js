// Draws solid models as an engraving: a geometry pass lays down hatching whose lines swell
// with the shade, then a second pass cuts the outlines and prints ink, ground and spot color.
import { buildModel, move, pose } from './model.js'

const COMMON = `#version 300 es
precision highp float;
`
const SOLID_VS = COMMON + `
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec2 aH;
layout(location=3) in vec2 aI;
uniform mat4 uM, uVP;
uniform vec3 uLight;
uniform float uDrop;
out vec3 vN, vW;
out vec2 vH;
flat out float vId;
out float vTone;
void main() {
  vec4 w = uM * vec4(aP, 1.);
  // The shadow pass slides every point along the light until it meets the tray.
  w.xyz -= uDrop * uLight * (max(w.y, 0.) / uLight.y);
  vW = w.xyz;
  vN = mat3(uM) * aN;
  vH = aH;
  vId = aI.x;
  vTone = aI.y;
  gl_Position = uVP * w;
}`

const FLAT_FS = COMMON + `
flat in float vId;
in vec3 vN;
uniform float uId;
layout(location=0) out vec4 o0;
void main() { o0 = vec4((mod(vId - 1. + uId, 250.) + 1.) / 255., normalize(vN).xy * .5 + .5, 1.); }`

const SOLID_FS = COMMON + `
in vec3 vN, vW;
in vec2 vH;
flat in float vId;
in float vTone;
uniform vec3 uLight, uEye;
uniform float uId, uPitch, uNight, uCut, uFloor;
uniform vec2 uSize;
uniform sampler2D uShade;
layout(location=0) out vec4 oInk;
layout(location=1) out vec4 oEdge;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Parallel lines at an even pitch on screen. "weight" is the share of the surface they cover.
float lines(float across, float along, float weight, float pitch) {
  float span = length(vec2(dFdx(across), dFdy(across)));
  if (span < 1e-7) return weight;
  float level = -log2(pitch * span);
  float fine = smoothstep(.15, .85, fract(level));
  float f = exp2(floor(level));
  // The wobble shrinks as finer lines arrive, so nothing jumps where the pitch doubles.
  float x = across * f + (noise(vec2(along * 9., across * 31.)) - .5) * .14 * (1. - .5 * fine);
  float d = abs(fract(x + .5) - .5);
  float px = 1. / (f * span);
  weight *= .86 + .28 * noise(vec2(along * 23., across * 47.));
  float half0 = .5 * weight / (1. + fine);
  float half1 = half0 * fine;
  float a = clamp((half0 - d) * px + .5, 0., 1.) * min(1., half0 * 2. * px);
  float b = clamp((half1 - (.5 - d)) * px + .5, 0., 1.) * min(1., half1 * 2. * px);
  return max(a, b);
}
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vW);
  if (dot(n, v) < 0.) n = -n;
  vec3 r = reflect(-v, n);
  float light, spot = 0., gleam = 0., cross0 = .6, shade = 0.;
  if (vTone > 2.5) {
    // The tray: turned rings that catch the light like a record.
    vec2 around = normalize(vW.xz + 1e-5), h = normalize((uLight + v).xz);
    float sheen = pow(abs(dot(around, h)), 5.);
    light = .3 + .5 * sheen;
    vec2 at = gl_FragCoord.xy / uSize;
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.4, far = sqrt((float(i) + .5) / 16.);
      shade += texture(uShade, at + vec2(cos(a) * uSize.y / uSize.x, sin(a)) * far * .011).a;
    }
    shade /= 16.;
    light *= 1. - .93 * shade;
    light = uNight > .5 ? light * .8 : mix(.93, .12, shade * (.75 + .25 * noise(vW.xz * vec2(3., 30.)))) - .12 * (1. - sheen);
  } else if (vTone > 1.5) {
    float key = dot(n, uLight);
    light = smoothstep(-.35, .95, key) * .95 + .1 * smoothstep(.55, 1., 1. - dot(n, v));
    vec3 q = r - uLight;
    gleam = smoothstep(.26, .2, length(q));
    spot = 1.;
    light = max(light, gleam);
    cross0 = .5;
  } else {
    // Polished metal is mostly a picture of the room: a bright sky, a dark horizon, a pale floor.
    float key = max(dot(n, uLight), 0.);
    float sky = smoothstep(-.12, .55, r.y);
    float ground = smoothstep(-.1, -.75, r.y) * .42;
    float side = smoothstep(.93, .3, abs(r.x + .12));
    light = .06 + .5 * key + .5 * sky * side + ground + .7 * pow(max(dot(r, uLight), 0.), 14.);
    light *= mix(1., .62, smoothstep(.45, .0, dot(n, v)));
    light = light * 1.08 + mix(.3, .1, uNight) * max(dot(n, v), 0.) - vTone * 1.05;
    light *= .72 + .28 * smoothstep(0., .5, vW.y + .2);
  }
  light = clamp(light, 0., 1.);
  float dark = 1. - light;
  float ink;
  if (uNight > .5 && spot < .5) {
    // White-line engraving: the cuts are the light.
    float w = smoothstep(.1, 1., light) * .92 * uCut;
    ink = lines(vH.x, vH.y, w, uPitch);
    if (light > .86) ink = max(ink, smoothstep(.86, .97, light) * uCut);
  } else {
    float w = smoothstep(.16, 1.02, dark) * uCut;
    ink = lines(vH.x, vH.y, w, uPitch);
    ink = max(ink, lines(vH.y + vH.x * .35, vH.x, smoothstep(cross0, 1.15, dark) * uCut, uPitch * .94));
    if (dark > .93) ink = max(ink, smoothstep(.93, 1., dark) * uCut);
  }
  // A floor is bare ground that only exists where a shadow falls on it.
  bool bare = uFloor > .5 && vTone > 2.5;
  if (bare && shade < .02) discard;
  oInk = vec4(ink, spot, gleam, 1.);
  oEdge = vec4((mod(vId - 1. + uId, 250.) + 1.) / 255., n.xy * .5 + .5, 1.);
  if (bare) oEdge = vec4(0.);
}`

const SCREEN_VS = COMMON + `
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`

const PRINT_FS = COMMON + `
uniform sampler2D uInk, uEdge, uGhost;
uniform vec3 uPaper, uLine, uSpot, uDeep;
uniform float uScale, uWeight, uGhostAlpha;
out vec4 color;
const vec2 around[8] = vec2[8](vec2(1, 0), vec2(-1, 0), vec2(0, 1), vec2(0, -1), vec2(.7, .7), vec2(-.7, .7), vec2(.7, -.7), vec2(-.7, -.7));
void main() {
  vec2 size = vec2(textureSize(uInk, 0));
  vec3 sum = vec3(0.);
  // Most of the sheet is bare. Skip it unless something is close by.
  vec2 mid = gl_FragCoord.xy * uScale, reach = vec2(uWeight * uScale * 2.);
  float near = texture(uInk, mid / size).a;
  for (int i = 0; i < 8; i++) near += texture(uInk, (mid + around[i] * reach) / size).a;
  if (near == 0. && uGhostAlpha == 0.) { color = vec4(uPaper, 1.); return; }
  for (int s = 0; s < 4; s++) {
    vec2 px = (gl_FragCoord.xy + vec2(s & 1, s >> 1) * .5 - .25) * uScale;
    vec4 ink = texture(uInk, px / size), here = texture(uEdge, px / size);
    float outline = 0., crease = 0.;
    float ghostHere = uGhostAlpha > 0. ? texture(uGhost, px / size).r : 0., ghost = 0.;
    for (int i = 0; i < 8; i++) {
      // Heavier on the side away from the light, as a burin is pressed into the shade.
      float w = uWeight * uScale * (1. + .55 * dot(around[i], vec2(-.6, .8)));
      vec4 there = texture(uEdge, (px + around[i] * w) / size);
      if (abs(there.r - here.r) > .002) outline = 1.;
      vec4 close = texture(uEdge, (px + around[i] * uScale * .62) / size);
      if (distance(close.gb, here.gb) > .2) crease = 1.;
      if (uGhostAlpha > 0. && abs(texture(uGhost, (px + around[i] * uScale * .8) / size).r - ghostHere) > .002) ghost = 1.;
    }
    vec3 c = uPaper;
    if (ink.a > .5) {
      c = mix(c, uSpot, ink.g);
      c = mix(c, uPaper.r > .5 ? vec3(1., .97, .9) : vec3(1., .94, .84), ink.b);
      c = mix(c, ink.g > .5 ? uDeep : uLine, ink.r);
    }
    if (uGhostAlpha > 0.) {
      float dash = step(.42, fract((gl_FragCoord.x - gl_FragCoord.y) / (7. * uWeight)));
      c = mix(c, uSpot, ghost * dash * uGhostAlpha * (ink.a > .5 && here.r * 255. > 3.5 ? .3 : 1.));
    }
    c = mix(c, ink.g > .5 ? uDeep : uLine, max(outline, crease * .8));
    sum += c;
  }
  color = vec4(sum / 4., 1.);
}`

const TRACE_VS = COMMON + `
layout(location=0) in vec3 aP;
layout(location=1) in vec4 aC;
out vec4 vC;
out float vEdge;
void main() { vC = aC; vEdge = aP.z; gl_Position = vec4(aP.xy, 0., 1.); }`
const TRACE_FS = COMMON + `
in vec4 vC;
in float vEdge;
uniform sampler2D uEdge;
uniform float uScale;
out vec4 color;
void main() {
  float id = texture(uEdge, gl_FragCoord.xy * uScale / vec2(textureSize(uEdge, 0))).r * 255.;
  float a = vC.a * smoothstep(1., .55, abs(vEdge));
  // Lines pass behind the arm. The tray and empty ground leave them visible.
  if (id > 3.5 && id < 199.5) a *= .12;
  color = vec4(vC.rgb * a, a);
}`

export const themes = {
  paper: { paper: '#f6f4ec', line: '#201f1b', spot: '#e8481a', deep: '#2a0d04', night: 0 },
  night: { paper: '#121211', line: '#f3eedd', spot: '#ff5a26', deep: '#1a0803', night: 1 },
  signal: { paper: '#f55b24', line: '#120804', spot: '#f7f1df', deep: '#120804', night: 0 },
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

export function look(eye, target, fov, aspect, shift = [0, 0]) {
  const unit = (v) => v.map((n) => n / Math.hypot(...v))
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const back = unit(eye.map((e, i) => e - target[i]))
  const right = unit(cross([0, 1, 0], back))
  const up = cross(back, right)
  const f = 1 / Math.tan(fov / 2)
  const [near, far] = [1, 60]
  const rows = [right, up, back].map((axis) => [...axis, -dot(axis, eye)])
  const clip = [
    rows[0].map((n, i) => (n * f) / aspect - shift[0] * rows[2][i]),
    rows[1].map((n, i) => n * f - shift[1] * rows[2][i]),
    rows[2].map((n, i) => (n * (far + near)) / (near - far) + (i === 3 ? (2 * far * near) / (near - far) : 0)),
    rows[2].map((n) => -n),
  ]
  const m = new Float32Array(16)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) m[c * 4 + r] = clip[r][c]
  return { matrix: m, eye, right, up, back }
}

export function createEngraver(canvas, theme, tray) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  // Drawing on the processor takes up to a second a frame and holds up the whole page.
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return null
  const program = (vs, fs) => {
    const p = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(p, shader)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n'))
    const at = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i)
      at[name] = gl.getUniformLocation(p, name)
    }
    return { p, at }
  }
  const engrave = program(SOLID_VS, SOLID_FS)
  const flat = program(SOLID_VS, FLAT_FS)
  const print = program(SCREEN_VS, PRINT_FS)
  const trace = program(TRACE_VS, TRACE_FS)
  const mesh = (data) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    let offset = 0
    ;[3, 3, 2, 2].forEach((size, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset)
      offset += size * 4
    })
    return { vao, count: data.length / 10 }
  }
  let meshes
  function setTray(size) {
    const model = buildModel(size)
    meshes = Object.fromEntries(Object.entries(model).map(([k, v]) => [k, Array.isArray(v) ? v.map(mesh) : mesh(v)]))
  }
  setTray(tray)

  const traceVao = gl.createVertexArray()
  const traceBuffer = gl.createBuffer()
  gl.bindVertexArray(traceVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, traceBuffer)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12)

  const targets = {}
  function target(name, width, height, count, filter) {
    const old = targets[name]
    if (old) {
      old.textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteRenderbuffer(old.depth)
      gl.deleteFramebuffer(old.frame)
    }
    const frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    const textures = Array.from({ length: count }, (_, i) => {
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0)
      return texture
    })
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
    const depth = gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    targets[name] = { frame, textures, depth, width, height }
  }

  let ratio = 1
  let scale = 1
  function resize(width, height, dpr, sharpness) {
    ratio = dpr
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    scale = sharpness
    const w = Math.round(canvas.width * scale)
    const h = Math.round(canvas.height * scale)
    target('scene', w, h, 2, gl.NEAREST)
    target('ghost', w, h, 1, gl.NEAREST)
    target('shade', Math.round(w / 2), Math.round(h / 2), 1, gl.LINEAR)
  }

  const colors = Object.fromEntries(Object.entries(themes[theme]).map(([k, v]) => [k, typeof v === 'string' ? rgb(v) : v]))
  const light = [-0.46, 0.74, 0.49].map((n) => n / Math.hypot(0.46, 0.74, 0.49))

  function begin(prog, dest, camera, drop) {
    gl.useProgram(prog.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.frame)
    gl.viewport(0, 0, dest.width, dest.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(prog.at.uVP, false, camera.matrix)
    gl.uniform3fv(prog.at.uLight, light)
    gl.uniform1f(prog.at.uDrop, drop)
  }
  function draw(prog, part, matrix, id) {
    gl.uniformMatrix4fv(prog.at.uM, false, matrix)
    gl.uniform1f(prog.at.uId, id)
    gl.bindVertexArray(part.vao)
    gl.drawArrays(gl.TRIANGLES, 0, part.count)
  }
  function drawArm(prog, { q, grip, at: [x, z] = [0, 0] }, id, parts = ['base', 'turret', 'upper', 'fore', 'hand']) {
    const at = pose(q, grip, move(x, 0, z))
    for (const part of parts) draw(prog, meshes[part], at[part], id)
    at.jaws.forEach((m, i) => draw(prog, meshes.jaws[i], m, id))
  }

  // scene: { camera, arms, ball, ghost, ghostAlpha, traces, cut, pitch, floor }
  function render(scene) {
    const { camera } = scene
    gl.enable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)

    begin(flat, targets.shade, camera, 1)
    for (const arm of scene.arms) drawArm(flat, arm, 0)
    if (scene.ball) draw(flat, meshes.ball, move(...scene.ball), 0)

    begin(engrave, targets.scene, camera, 0)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, targets.shade.textures[0])
    gl.uniform1i(engrave.at.uShade, 0)
    gl.uniform3fv(engrave.at.uEye, camera.eye)
    gl.uniform2f(engrave.at.uSize, targets.scene.width, targets.scene.height)
    gl.uniform1f(engrave.at.uPitch, scene.pitch * ratio * scale)
    gl.uniform1f(engrave.at.uNight, colors.night)
    gl.uniform1f(engrave.at.uCut, scene.cut ?? 1)
    gl.uniform1f(engrave.at.uFloor, scene.floor ? 1 : 0)
    draw(engrave, meshes.top, move(0, 0, 0), 0)
    if (!scene.floor) draw(engrave, meshes.rim, move(0, 0, 0), 0)
    // Neighbours need different ids or the outline between them disappears.
    scene.arms.forEach((arm, i) => drawArm(engrave, arm, i * 37))
    if (scene.ball) draw(engrave, meshes.ball, move(...scene.ball), 0)

    const ghost = scene.ghost ? scene.ghostAlpha : 0
    if (ghost) {
      begin(flat, targets.ghost, camera, 0)
      drawArm(flat, { q: scene.ghost, grip: 0.55 }, 0, ['upper', 'fore', 'hand'])
    }

    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.useProgram(print.p)
    ;[targets.scene.textures[0], targets.scene.textures[1], targets.ghost.textures[0]].forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
    })
    gl.uniform1i(print.at.uInk, 0)
    gl.uniform1i(print.at.uEdge, 1)
    gl.uniform1i(print.at.uGhost, 2)
    gl.uniform1f(print.at.uGhostAlpha, ghost)
    gl.uniform3fv(print.at.uPaper, colors.paper)
    gl.uniform3fv(print.at.uLine, colors.line)
    gl.uniform3fv(print.at.uSpot, colors.spot)
    gl.uniform3fv(print.at.uDeep, colors.deep)
    gl.uniform1f(print.at.uScale, scale)
    gl.uniform1f(print.at.uWeight, ratio * 0.8)
    gl.bindVertexArray(null)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (scene.traces?.length) {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(trace.p)
      gl.uniform1i(trace.at.uEdge, 1)
      gl.uniform1f(trace.at.uScale, scale)
      gl.bindVertexArray(traceVao)
      gl.bindBuffer(gl.ARRAY_BUFFER, traceBuffer)
      const data = ribbons(scene.traces, camera.matrix)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 7)
    }
  }

  // Project each trace and give it an even width on screen.
  function ribbons(traces, m) {
    const out = []
    const kx = canvas.width / 2
    const ky = canvas.height / 2
    for (const { points, width, color, alpha, fade } of traces) {
      const c = color === 'spot' ? colors.spot : colors.line
      const flatPoints = points.map(([x, y, z]) => {
        const w = m[3] * x + m[7] * y + m[11] * z + m[15]
        return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * kx, ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * ky]
      })
      const h = ((width + 0.8) * ratio) / 2
      for (let i = 0; i < flatPoints.length - 1; i++) {
        const [x0, y0] = flatPoints[i]
        const [x1, y1] = flatPoints[i + 1]
        const l = Math.hypot(x1 - x0, y1 - y0)
        if (l < 0.01) continue
        const nx = (-(y1 - y0) / l) * h
        const ny = ((x1 - x0) / l) * h
        const a0 = alpha * (fade ? 1 - i / flatPoints.length : 1)
        const a1 = alpha * (fade ? 1 - (i + 1) / flatPoints.length : 1)
        const v = (x, y, side, a) => out.push(x / kx, y / ky, side, c[0], c[1], c[2], a)
        v(x0 + nx, y0 + ny, 1, a0); v(x0 - nx, y0 - ny, -1, a0); v(x1 + nx, y1 + ny, 1, a1)
        v(x1 + nx, y1 + ny, 1, a1); v(x0 - nx, y0 - ny, -1, a0); v(x1 - nx, y1 - ny, -1, a1)
      }
    }
    return new Float32Array(out)
  }

  return { render, resize, setTray, destroy: () => gl.getExtension('WEBGL_lose_context')?.loseContext() }
}
