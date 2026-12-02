import { chromium } from 'playwright-chromium'

const URL = 'http://localhost:8778/sims/simple-machines/'
const OUT = '/tmp/opencode'
const WHEEL = { x: 480, cy: 404, crankR: 76 }
const TAU = Math.PI * 2

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForSelector('#stage canvas')
await page.waitForFunction(() => document.fonts && document.fonts.status === 'loaded')
await page.waitForTimeout(500)

const view = await page.evaluate(() => {
  const c = document.querySelector('#stage canvas')
  const r = c.getBoundingClientRect()
  const s = Math.min(r.width / 960, r.height / 640)
  return { x: r.x, y: r.y, s, ox: (r.width - 960 * s) / 2, oy: (r.height - 640 * s) / 2 }
})
const P = (wx, wy) => ({ x: view.x + view.ox + wx * view.s, y: view.y + view.oy + wy * view.s })
const canvasData = () => page.evaluate(() => document.querySelector('#stage canvas').toDataURL())

let angle = 0
async function turnTo(target, steps = 80) {
  const a0 = -Math.PI / 2 + angle
  const a1 = -Math.PI / 2 + target
  const p0 = P(WHEEL.x + WHEEL.crankR * Math.cos(a0), WHEEL.cy + WHEEL.crankR * Math.sin(a0))
  await page.mouse.move(p0.x, p0.y)
  await page.mouse.down()
  for (let i = 1; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps)
    const q = P(WHEEL.x + WHEEL.crankR * Math.cos(a), WHEEL.cy + WHEEL.crankR * Math.sin(a))
    await page.mouse.move(q.x, q.y)
    await page.waitForTimeout(3)
  }
  await page.mouse.up()
  await page.waitForTimeout(250)
  angle = target
}

await page.getByRole('button', { name: 'Wheel', exact: true }).click()
await page.waitForTimeout(250)
const initial = await canvasData()
await page.screenshot({ path: `${OUT}/sm-wheel-push-initial.png` })

for (const [name, target] of [
  ['quarter', Math.PI / 2],
  ['half', Math.PI],
  ['three-quarter', 1.5 * Math.PI]
]) {
  await turnTo(target)
  await page.screenshot({ path: `${OUT}/sm-wheel-push-cw-${name}.png` })
}

// Reverse to -0.25 turns
await turnTo(-Math.PI / 2)
await page.screenshot({ path: `${OUT}/sm-wheel-push-ccw-quarter.png` })
await turnTo(-Math.PI)
await page.screenshot({ path: `${OUT}/sm-wheel-push-ccw-half.png` })

await page.getByRole('button', { name: 'Reset', exact: true }).click()
await page.waitForTimeout(250)
const reset = await canvasData()

await page.getByRole('button', { name: 'Play', exact: true }).click()
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}/sm-wheel-push-play.png` })
await page.getByRole('button', { name: 'Pause', exact: true }).click()

console.log({
  resetIdentical: initial === reset,
  hint: await page.locator('.readout').textContent(),
  errors
})
await browser.close()
