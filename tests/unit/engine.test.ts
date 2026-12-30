import { describe, expect, test } from 'vitest'
import deedsJson from '../../src/content/deeds.json'
import { PRAYERS, type Deed, type Practice } from '../../src/content/schema.ts'
import { evaluate } from '../../src/engine/progress.ts'
import { observation, suggest } from '../../src/engine/suggest.ts'
import type { DayLog, Habit, PrayerStatus, Profile } from '../../src/engine/types.ts'
import { addDays } from '../../src/lib/dates.ts'
import { NO_ADJUST } from '../../src/lib/prayerTimes.ts'

const deeds = deedsJson as unknown as Deed[]
const START = '2027-01-04'
const TODAY = addDays(START, 7)
const profile = (x: Partial<Profile> = {}): Profile => ({
  id: 'me', lang: 'ml', district: 'malappuram', pauseEnabled: false, pauses: [], observeFrom: START, adjust: NO_ADJUST,
  routine: { wake: '05:30', sleep: '22:30', commute: false, sharedMeals: false }, ...x,
})
type Missed = Partial<Record<(typeof PRAYERS)[number], number>>
/** A week where each prayer in `missed` is missed on its first n days. */
const week = (missed: Missed = {}, practices: Partial<Record<Practice, number>> = {}, n = 7): DayLog[] =>
  Array.from({ length: n }, (_, i) => ({
    date: addDays(START, i),
    prayers: Object.fromEntries(PRAYERS.map((p) => [p, (i < (missed[p] ?? 0) ? 'missed' : 'ontime') as PrayerStatus])),
    practices: (Object.keys(practices) as Practice[]).filter((k) => i < practices[k]!),
  }))
const habit = (x: Partial<Habit> = {}): Habit =>
  ({ id: 'h', deedId: 'swalath', anchor: 'after:maghrib', level: 0, startedOn: START, windowStart: START, status: 'active', ...x })

describe('observation', () => {
  test('needs 7 days and at least 5 logged', () => {
    expect(observation(profile(), week({}, {}, 6), addDays(START, 6)).ready).toBe(false)
    expect(observation(profile(), week(), addDays(START, 6)).ready).toBe(true)
    expect(observation(profile(), week({}, {}, 5), TODAY).ready).toBe(true)
    expect(observation(profile(), week({}, {}, 4), addDays(START, 20)).ready).toBe(false)
  })
  test('any 7 days include a Friday', () => {
    for (let s = 0; s < 7; s++)
      expect(Array.from({ length: 7 }, (_, i) => new Date(addDays(START, s + i)).getUTCDay())).toContain(5)
  })
})

describe('suggest', () => {
  test('steady user gets a tiny, easy voluntary deed', () => {
    const [s] = suggest(profile(), week(), [], deeds, TODAY)
    expect(s!.deed.category).not.toBe('fard')
    expect(s!.deed.difficulty).toBe(1)
    expect(s!.deed.steps[0]!.seconds).toBeLessThanOrEqual(30)
  })
  test('missed obligatory prayer comes first: the one nearest to steady', () => {
    const [s] = suggest(profile(), week({ fajr: 6, asr: 2 }), [], deeds, TODAY)
    expect([s!.deed.id, s!.anchor]).toEqual(['fard-adhan', 'adhan:asr'])
    expect(s!.reasons).toEqual([{ code: 'fard', prayer: 'asr', days: 5, of: 7 }])
  })
  test('Subh is supported the night before, then the next prayer follows', () => {
    const logs = week({ fajr: 3, isha: 5 })
    const [s] = suggest(profile(), logs, [], deeds, TODAY)
    expect([s!.deed.id, s!.anchor]).toEqual(['fard-fajr-prep', 'sleep'])
    const [next] = suggest(profile(), logs, [habit({ deedId: s!.deed.id, anchor: 'sleep' })], deeds, TODAY)
    expect(next!.anchor).toBe('adhan:isha')
  })
  test('unanswered is not treated as missed', () => {
    const logs = week().map((l) => ({ ...l, prayers: {} }))
    const all = suggest(profile(), logs, [], deeds, TODAY)
    expect(all.some((s) => s.deed.category === 'fard')).toBe(false)
    expect(all.flatMap((s) => s.reasons).some((r) => r.code === 'anchor')).toBe(false)
  })
  test('leaves out what is already a habit, favours what is done sometimes', () => {
    const all = suggest(profile(), week({}, { swalath: 5, salam: 3 }), [], deeds, TODAY)
    expect(all.some((s) => s.deed.practice === 'swalath')).toBe(false)
    expect(all[0]!.deed.id).toBe('salam-at-home')
    expect(all[0]!.reasons).toContainEqual({ code: 'sometimes', days: 3 })
  })
  test('the chosen area moves a deed up', () => {
    const rank = (p: Profile) => suggest(p, week(), [], deeds, TODAY).findIndex((s) => s.deed.id === 'daily-coin')
    expect(rank(profile({ priority: 'charity' }))).toBeLessThan(rank(profile({ priority: 'quran' })))
  })
  test('during a pause: no prayer, no Qur\'an, no prayer moments', () => {
    const p = profile({ pauses: [{ from: addDays(START, 3) }] })
    const logs = week({ fajr: 7 }).map((l, i) => (i >= 3 ? { ...l, prayers: {} } : l))
    const all = suggest(p, logs, [], deeds, TODAY)
    expect(all.length).toBeGreaterThan(3)
    for (const s of all) {
      expect(s.deed.duringPause).toBe(true)
      expect(['fard', 'salah', 'quran']).not.toContain(s.deed.category)
      expect(s.anchor).not.toContain(':')
    }
  })
  test('commute deeds need a commute; same input gives same output', () => {
    expect(suggest(profile(), week(), [], deeds, TODAY).some((s) => s.anchor === 'commute')).toBe(false)
    expect(suggest(profile(), week(), [], [...deeds].reverse(), TODAY)).toEqual(suggest(profile(), week(), [], deeds, TODAY))
  })
})

describe('evaluate', () => {
  const swalath = deeds.find((d) => d.id === 'swalath')!
  const quran = deeds.find((d) => d.id === 'quran-few-ayahs')!
  const run = (n: number, h: Partial<Habit> = {}, active = 1, today = addDays(START, 14)) =>
    evaluate(profile(), habit(h), swalath, new Set(Array.from({ length: n }, (_, i) => addDays(START, i))), active, today)
  test('12 of 14 grows, 11 does not', () => {
    expect(run(12)).toEqual({ kind: 'grow', done: 12, of: 14, canLevelUp: true, canAdd: true })
    expect(run(11).kind).toBe('steady')
  })
  test('under 5 of 14 shrinks, 5 does not', () => {
    expect(run(4)).toEqual({ kind: 'shrink', done: 4, of: 14, canLevelDown: false })
    expect(run(5).kind).toBe('steady')
    expect(run(4, { level: 1 })).toMatchObject({ canLevelDown: true })
  })
  test('nothing is decided before 14 days, and today is not held against the user', () => {
    expect(run(2, {}, 1, addDays(START, 13)).kind).toBe('steady')
  })
  test('never more than 3 active, and stops at the last step', () => {
    expect(run(14, {}, 3)).toMatchObject({ canAdd: false, canLevelUp: true })
    expect(run(14, { level: 2 }, 3).kind).toBe('steady')
  })
  test('paused days are not counted as missed', () => {
    const p = profile({ pauses: [{ from: addDays(START, 5), to: addDays(START, 11) }] })
    const days = new Set([0, 1, 2, 3, 4, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => addDays(START, i)))
    const h = habit({ deedId: quran.id })
    expect(evaluate(p, h, quran, days, 1, addDays(START, 19))).toMatchObject({ kind: 'steady', of: 13 })
    expect(evaluate(p, h, quran, days, 1, addDays(START, 21))).toMatchObject({ kind: 'grow', done: 13, of: 14 })
  })
})
