// Run the catch study without a browser: node scripts/check_catch.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createWorld, DELAY, FINGER_TIME, FUTURES, fingertip, random, solve } from '../src/catch/world.js'

const reached = fingertip(solve(1.2, 0.6, 0.7, -1))
;[1.2, 0.6, 0.7].forEach((v, i) => assert(Math.abs(reached[i] - v) < 1e-9))

const copy = readFileSync(new URL('../src/CatchStudy.jsx', import.meta.url), 'utf8').replace(/\s+/g, ' ')
for (const fact of [`${DELAY * 1000} milliseconds late`, `another ${FINGER_TIME * 1000} to close`, `${FUTURES} ways`])
  assert(copy.includes(fact), `the homepage should say "${fact}"`)

function trial(predicts, tray, wild) {
  const throws = 80
  const world = createWorld({ tray, seed: 11 })
  const rand = random(5)
  world.predicts = predicts
  const times = []
  let grabs = 0
  for (let n = 0; n < throws; n++) {
    if (wild) {
      // A visitor can let go anywhere, in any direction, at any speed.
      const angle = 6.283 * rand()
      world.hold(tray * Math.cos(angle), 3.4 * rand(), tray * Math.sin(angle))
      for (let i = 0; i < 20; i++) world.step(1 / 60)
      world.release(16 * rand() - 8, 12 * rand() - 5, 6 * rand() - 3)
    } else world.toss()
    let t = 0
    while (world.phase !== 'rest') {
      world.step(1 / 60)
      t += 1 / 60
      const { x, y, z } = world.ball
      assert([x, y, z, ...world.q].every(Number.isFinite), 'finite state')
      assert(Math.hypot(x, z) < tray + 0.3, 'the ball left the tray')
      assert(t < 25, `throw ${n} never finished (${world.phase})`)
    }
    times.push(world.took)
    grabs += world.grabs
  }
  assert.equal(world.throws, throws)
  times.sort((a, b) => a - b)
  return { firstTry: world.firstTry / throws, medianSeconds: +times[throws >> 1].toFixed(2), grabs: grabs / throws }
}

for (const tray of [1.75, 2.2]) {
  for (const wild of [false, true]) {
    const predict = trial(true, tray, wild)
    const react = trial(false, tray, wild)
    console.log(`tray ${tray}, ${wild ? 'arbitrary throws' : 'lobs'}`, { predict, react })
    assert(predict.firstTry > (wild ? 0.6 : 0.9), 'prediction should succeed on the first grab')
    assert(react.medianSeconds > predict.medianSeconds * 1.5, 'reacting should take longer')
    assert(react.grabs > predict.grabs + 1, 'reacting should need more grabs')
  }
}
console.log('Catch study checks passed')
