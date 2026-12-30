// Walks a simulated user through five weeks. Needs `npm run build:preview` first.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)('playwright')

const shots = process.env.SHOTS
const server = await preview({ base: '/Small/', build: { outDir: 'dist-preview' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const url = `http://127.0.0.1:${server.httpServer.address().port}/Small/`
const browser = await chromium.launch()
const START = Date.parse('2027-01-04T21:30:00+05:30')
const TEXT = Object.fromEntries(['ml', 'en'].map((l) => [l, JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'))]))

async function journey(lang) {
  const t = TEXT[lang]
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', acceptDownloads: true, colorScheme: lang === 'en' ? 'dark' : 'light' })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('dialog', (d) => d.accept())
  await page.clock.install({ time: START })
  const goto = async (day) => { await page.clock.setSystemTime(START + day * 86400000); await page.reload() }
  const btn = (name, o = {}) => page.getByRole('button', { name, exact: true, ...o })
  const look = async (name) => {
    await page.getByText(t['app.trial']).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.equal(over, 0, `${lang} ${name}: page scrolls sideways by ${over}px`)
    if (shots) await page.screenshot({ path: `${shots}/${lang}-${name}.png`, fullPage: true })
  }
  await page.goto(url)
  await btn(lang === 'ml' ? 'മലയാളം' : 'English').click()
  await look('1-setup')
  await btn(t['common.next']).click()
  await page.getByLabel(t['setup.pause']).check()
  await look('2-routine')
  await btn(t['setup.start']).click()

  for (let day = 0; day < 7; day++) {
    if (day) await goto(day)
    const save = btn(t['check.save'])
    await save.waitFor()
    assert.ok(await save.isDisabled(), 'empty check-in cannot be saved')
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'])
      await page.getByRole('group', { name: t[`prayer.${p}`], exact: true }).getByRole('button', { name: t['status.ontime'], exact: true }).click()
    if (day < 2) await btn(t['practice.salam']).click()
    if (day === 1) await look('3-checkin')
    await save.click()
    if (day < 6) await page.getByText(t['check.saved']).waitFor()
  }
  // Seventh day saved: the first suggestion appears.
  await page.getByRole('heading', { name: t['suggest.title'] }).waitFor()
  await look('4-suggestion')
  await btn(t['suggest.accept']).click()
  await page.locator('.habit').waitFor()

  for (let day = 7; day <= 20; day++) {
    await goto(day)
    await btn(t['today.markDone']).click()
    await btn(t['today.done']).waitFor()
  }
  // 14 of 14: offered a larger step or a second deed.
  await btn(t['grow.add']).waitFor()
  await look('5-grow')
  await btn(t['grow.add']).click()
  await btn(t['suggest.accept']).click()
  await page.locator('.habit').nth(1).waitFor()
  await btn(t['tab.progress']).click()
  await page.locator('.two-week').first().waitFor()
  await look('6-progress')
  await btn(t['tab.settings']).click()
  await look('7-settings')

  // Backup, delete, restore.
  const [file] = await Promise.all([page.waitForEvent('download'), btn(t['settings.export']).click()])
  const path = await file.path()
  await btn(t['settings.delete']).click()
  await btn(t['common.next']).waitFor()
  assert.equal((await page.evaluate(async () => (await indexedDB.databases()).length)) > 0, true)
  await btn(t['common.next']).click()
  await btn(t['setup.start']).click()
  await btn(t['tab.settings']).click()
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await page.getByText(t['settings.importBad']).waitFor()
  await page.locator('input[type=file]').setInputFiles(path)
  await page.getByText(t['settings.imported']).waitFor()
  await btn(t['tab.today']).click()
  await page.locator('.habit').nth(1).waitFor()

  // Two weeks away: gentle, and offered something easier.
  await goto(36)
  await btn(t['shrink.swap']).first().waitFor()
  await look('8-shrink')

  // Pause, then offline.
  await page.getByLabel(t['pause.on']).click()
  await page.locator('input[type=checkbox]:checked').waitFor()
  assert.equal(await btn(t['shrink.swap']).count(), 0, 'no decisions are asked for during a pause')
  await look('9-pause')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await ctx.setOffline(true)
  await page.reload()
  await page.locator('.habit').first().waitFor()
  // Both fonts must come from the offline cache, whichever language is showing.
  assert.equal(await page.evaluate(async () => (await Promise.all([document.fonts.load("16px 'Noto Sans Malayalam'", 'അ'), document.fonts.load("16px 'Amiri'", 'ا')])).every((f) => f.length > 0)), true)
  assert.deepEqual(errors, [])
  await ctx.close()
  console.log(`ok: ${lang}`)
}
/** Someone who missed Asr twice and Subh often: Asr is supported first, and all five stay obligatory. */
async function missedPrayer() {
  const t = TEXT.en
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kolkata' })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  await page.clock.install({ time: START })
  await page.goto(url)
  const btn = (name) => page.getByRole('button', { name, exact: true })
  await btn('English').click(); await btn(t['common.next']).click(); await btn(t['setup.start']).click()
  for (let day = 0; day < 7; day++) {
    if (day) { await page.clock.setSystemTime(START + day * 86400000); await page.reload() }
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      const missed = (p === 'asr' && day < 2) || (p === 'fajr' && day < 5)
      await page.getByRole('group', { name: t[`prayer.${p}`], exact: true }).getByRole('button', { name: t[missed ? 'status.missed' : 'status.ontime'], exact: true }).click()
    }
    await btn(t['check.save']).click()
    if (day < 6) await page.getByText(t['check.saved']).waitFor()
  }
  await page.getByText('When I hear the Asr adhan').waitFor()
  await page.getByText('You prayed Asr on 5 of 7 days').waitFor()
  await page.getByText('All five daily prayers are obligatory').waitFor()
  if (shots) await page.screenshot({ path: `${shots}/en-a-missed.png`, fullPage: true })
  await ctx.close()
  console.log('ok: missed prayer')
}
let failed = false
for (const r of await Promise.allSettled([journey('ml'), journey('en'), missedPrayer()])) if (r.status === 'rejected') { failed = true; console.error(r.reason) }
await browser.close()
await server.close()
process.exit(failed ? 1 : 0)
