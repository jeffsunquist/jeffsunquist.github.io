import { chromium } from 'playwright-chromium'

const URL = 'http://localhost:8778/sims/simple-machines/'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForSelector('#stage canvas')
await page.waitForTimeout(500)

for (const name of ['Ramp', 'Pulley', 'Lever', 'Wedge', 'Screw', 'Wheel']) {
  await page.getByRole('button', { name, exact: true }).click()
  await page.waitForTimeout(100)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(250)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.waitForTimeout(80)
  const pressed = await page.locator('#controls button[aria-pressed="true"]').textContent()
  if (pressed !== name) console.log('mismatch', name, pressed)
}
console.log('errors:', errors)
await browser.close()

const mobile = await chromium.launch()
for (const [name, width, height] of [['portrait', 390, 844], ['landscape', 844, 390]]) {
  const p2 = await mobile.newPage({ viewport: { width, height } })
  await p2.goto(URL, { waitUntil: 'networkidle' })
  await p2.waitForSelector('#stage canvas')
  await p2.getByRole('button', { name: 'Wheel', exact: true }).click()
  await p2.waitForTimeout(500)
  await p2.screenshot({ path: `/tmp/opencode/sm-wheel-push-${name}.png`, fullPage: true })
  const overflow = await p2.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  console.log(`${name}: horizontal overflow =`, overflow)
  await p2.close()
}
await mobile.close()
