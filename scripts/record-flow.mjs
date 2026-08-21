// Builds the prototype, walks the full practice flow in a phone-sized browser,
// and writes a video plus one screenshot per screen.
//
//   node scripts/record-flow.mjs
//
// The app is driven with ?speed=3 so the 20s prep and 45s recording play back
// in a watchable length while still showing the real countdown behaviour.

import { spawn, spawnSync } from 'node:child_process'
import { mkdir, rm, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import ffmpegPath from 'ffmpeg-static'

const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const mediaDir = path.join(root, 'media')
const shotsDir = path.join(mediaDir, 'screens')
const rawDir = path.join(mediaDir, '.raw')
const PORT = 4173
const BASE = `http://localhost:${PORT}`
const SPEED = 3

// Wider than the 480px breakpoint so the device frame is visible in the video.
const VIDEO = { width: 520, height: 920 }

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE, { signal: AbortSignal.timeout(1500) })
      if (res.ok) return
    } catch {
      // server not up yet
    }
    await wait(300)
  }
  throw new Error(`Preview server did not start on ${BASE}`)
}

// Below the 480px breakpoint the app should fill the viewport with no device
// frame. Captured separately so the responsive layout is verifiable.
async function captureMobile(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  const page = await context.newPage()
  await page.goto(`${BASE}/?speed=${SPEED}`)
  await page.waitForSelector('[data-screen="home"]')
  await page.screenshot({ path: path.join(shotsDir, 'mobile-home.png') })

  await page.getByRole('button', { name: 'Start practice' }).click()
  await page.getByRole('button', { name: /ready/i }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.waitForSelector('[data-screen="feedback"]', { timeout: 30000 })
  await wait(400)
  await page.screenshot({ path: path.join(shotsDir, 'mobile-feedback.png') })
  await context.close()
}

async function main() {
  await rm(mediaDir, { recursive: true, force: true })
  await mkdir(shotsDir, { recursive: true })
  await mkdir(rawDir, { recursive: true })

  console.log('Building...')
  const build = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' })
  if (build.status !== 0) throw new Error('Build failed')

  console.log('Starting preview server...')
  const server = spawn(
    'npx',
    ['vite', 'preview', '--port', String(PORT), '--strictPort'],
    { cwd: root, stdio: 'ignore' },
  )

  let browser
  try {
    await waitForServer()

    browser = await chromium.launch()
    const context = await browser.newContext({
      viewport: VIDEO,
      deviceScaleFactor: 2,
      recordVideo: { dir: rawDir, size: VIDEO },
    })
    const page = await context.newPage()

    const shot = (name) => page.screenshot({ path: path.join(shotsDir, `${name}.png`) })

    await page.goto(`${BASE}/?speed=${SPEED}`)
    await page.waitForSelector('[data-screen="home"]')
    await wait(1600)
    await shot('1-home')

    console.log('Home -> prompt')
    await page.getByRole('button', { name: 'Start practice' }).click()
    await page.waitForSelector('[data-screen="prompt"]')
    await wait(2400)
    await shot('2-prompt')

    console.log('Prompt -> recording')
    await page.getByRole('button', { name: /ready/i }).click()
    await page.waitForSelector('[data-screen="recording"]')
    await wait(3000)
    await shot('3-recording')

    // Hold until the countdown crosses into the final ten seconds so the
    // warning state is visible, then let it auto-stop.
    await page.waitForFunction(() => !!document.querySelector('.is-ending'), null, {
      timeout: 30000,
    })
    await wait(700)
    await shot('4-recording-ending')

    console.log('Recording -> processing')
    await page.waitForSelector('[data-screen="processing"]', { timeout: 30000 })
    await shot('5-processing')

    console.log('Processing -> feedback')
    await page.waitForSelector('[data-screen="feedback"]', { timeout: 30000 })
    await wait(2200)
    await shot('6-feedback-top')

    await page.evaluate(() => {
      const el = document.querySelector('.feedback')
      el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    })
    await wait(2200)
    await shot('7-feedback-bottom')

    // Try again keeps the same prompt and skips prep, and this pass ends with a
    // manual Stop rather than the timer running out.
    console.log('Feedback -> try again')
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.waitForSelector('[data-screen="recording"]')
    await wait(2600)
    await shot('8-try-again')
    await page.getByRole('button', { name: 'Stop' }).click()
    await page.waitForSelector('[data-screen="feedback"]', { timeout: 30000 })
    await wait(1600)

    console.log('Feedback -> new topic')
    await page.getByRole('button', { name: 'New topic' }).click()
    await page.waitForSelector('[data-screen="prompt"]')
    await wait(2600)
    await shot('9-new-topic')

    const video = page.video()
    await context.close()

    await captureMobile(browser)

    const webm = await video.path()
    const mp4 = path.join(mediaDir, 'smalltalk-flow.mp4')
    console.log('Converting to mp4...')
    const convert = spawnSync(
      ffmpegPath,
      [
        '-y',
        '-i',
        webm,
        '-r',
        '30',
        '-vf',
        `scale=${VIDEO.width}:${VIDEO.height}:flags=lanczos`,
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        mp4,
      ],
      { stdio: 'ignore' },
    )
    if (convert.status !== 0) {
      console.warn(`mp4 conversion failed; the raw webm is at ${webm}`)
    } else {
      await rm(rawDir, { recursive: true, force: true })
      console.log(`\nVideo:  ${mp4}`)
    }

    const shots = await readdir(shotsDir)
    console.log(`Frames: ${shotsDir} (${shots.length} screenshots)`)
  } finally {
    await browser?.close()
    server.kill('SIGTERM')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
