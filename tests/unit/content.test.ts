import { expect, test } from 'vitest'
import deedsJson from '../../src/content/deeds.json'
import noticesJson from '../../src/content/notices.json'
import { contentProblems, releaseProblems, type Deed, type Notice } from '../../src/content/schema.ts'
import en from '../../src/i18n/en.json'
import ml from '../../src/i18n/ml.json'
import { isBackup } from '../../src/lib/db.ts'
import { dailyReminder } from '../../src/lib/ics.ts'
import { NO_ADJUST, prayerTimes } from '../../src/lib/prayerTimes.ts'
import calendar from './kerala-calendar.json'

const deeds = deedsJson as unknown as Deed[]
const notices = noticesJson as unknown as Notice[]
const approve = <T extends object>(x: T) => ({ ...x, status: 'approved' as const, reviewer: 'Test', reviewedOn: '2027-01-01' })

test('content is well formed', () => expect(contentProblems(deeds, notices)).toEqual([]))
test('release gate blocks drafts and opens once all is approved', () => {
  const draft = <T extends object>(x: T) => ({ ...x, status: 'draft' as const })
  expect(releaseProblems(deeds.map(draft), notices.map(draft)).length).toBeGreaterThan(0)
  expect(releaseProblems(deeds.map(approve), notices.map(approve))).toEqual([])
  expect(contentProblems([{ ...deeds[0]!, status: 'approved' }], [])).toContain(`${deeds[0]!.id}: approved without reviewer and date (YYYY-MM-DD)`)
})
test('both languages have the same texts and placeholders', () => {
  expect(Object.keys(ml)).toEqual(Object.keys(en))
  const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
  for (const k of Object.keys(en) as (keyof typeof en)[]) expect(vars(ml[k]), k).toEqual(vars(en[k]))
})
test('prayer times stay within 2 minutes of the published Kerala calendar', () => {
  for (const [district, rows] of Object.entries(calendar)) for (const r of rows) {
    const [m, d] = r.date.split('-').map(Number)
    const t = prayerTimes(new Date(2027, m! - 1, d!, 12), district)
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
      let [h, min] = r[p].split(':').map(Number) as [number, number]
      if (p !== 'fajr' && h < 11) h += 12
      const ist = new Date(t[p].getTime() + 5.5 * 3600e3)
      expect(Math.abs(h * 60 + min - ist.getUTCHours() * 60 - ist.getUTCMinutes()), `${district} ${r.date} ${p}`).toBeLessThanOrEqual(2)
    }
  }
})
test('mosque adjustment moves only that prayer', () => {
  const day = new Date(2027, 0, 5, 12)
  const a = prayerTimes(day, 'kollam')
  const b = prayerTimes(day, 'kollam', { ...NO_ADJUST, isha: 4 })
  expect(b.isha.getTime() - a.isha.getTime()).toBe(4 * 60000)
  expect(b.fajr).toEqual(a.fajr)
})
test('calendar reminder repeats daily at the chosen local time', () => {
  const s = dailyReminder('A, b', '2027-01-05', '21:30', new Date('2027-01-05T00:00:00Z'))
  expect(s).toContain('DTSTART:20270105T213000\r\n')
  expect(s).toContain('RRULE:FREQ=DAILY')
  expect(s).toContain('SUMMARY:A\\, b')
})
test('foreign files are not accepted as backups', () => {
  for (const x of [null, [], {}, { app: 'cheriya-amal', version: 1 }, { app: 'cheriya-amal', version: 1, profile: [], logs: [], habits: [], done: [] }])
    expect(isBackup(x)).toBe(false)
})
