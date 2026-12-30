import { PRAYERS, anchorPrayer, type Anchor, type Deed, type Prayer } from '../content/schema.ts'
import { addDays, daysBetween, type Day } from '../lib/dates.ts'
import { isPaused, type DayLog, type Habit, type Profile } from './types.ts'

export const OBSERVE_DAYS = 7
export const MIN_LOGGED = 5
export const ALREADY_HABIT_DAYS = 5
const WEIGHT = { ease: 4, anchor: 3, sometimes: 2, priority: 1.5 }

export type Reason =
  | { code: 'ease'; seconds: number }
  | { code: 'anchor'; anchor: Anchor; days: number; of: number }
  | { code: 'sometimes'; days: number }
  | { code: 'priority' }
  | { code: 'fard'; prayer: Prayer; days: number; of: number }

export interface Suggestion { deed: Deed; anchor: Anchor; score: number; reasons: Reason[] }

export function observation(profile: Profile, logs: DayLog[], today: Day) {
  const mine = logs.filter((l) => l.date >= profile.observeFrom && l.date <= today)
  const elapsed = daysBetween(profile.observeFrom, today)
  const ready = mine.length >= OBSERVE_DAYS || (elapsed >= OBSERVE_DAYS && mine.length >= MIN_LOGGED)
  return { logs: mine, ready, dayNumber: elapsed + 1 }
}

interface PrayerStat { answered: number; prayed: number; missed: number; strength: number }
function prayerStats(profile: Profile, logs: DayLog[]) {
  const usable = logs.filter((l) => !isPaused(profile, l.date))
  return Object.fromEntries(PRAYERS.map((p) => {
    const s = usable.map((l) => l.prayers[p]).filter((x) => x !== undefined)
    const missed = s.filter((x) => x === 'missed').length
    const late = s.filter((x) => x === 'late').length
    const prayed = s.length - missed
    // No answers says nothing either way, so it sits in the middle.
    return [p, { answered: s.length, prayed, missed, strength: s.length ? (prayed - late / 2) / s.length : 0.5 }]
  })) as Record<Prayer, PrayerStat>
}

const easeOf = (d: Deed) => {
  const s = d.steps[0]!.seconds
  const time = s <= 15 ? 1 : s <= 30 ? 0.85 : s <= 60 ? 0.7 : s <= 180 ? 0.4 : 0.2
  return time * { 1: 1, 2: 0.7, 3: 0.4 }[d.difficulty]
}

/** Best suggestion first. Pure: the same input always gives the same answer. */
export function suggest(profile: Profile, logs: DayLog[], habits: Habit[], deeds: Deed[], today: Day): Suggestion[] {
  const paused = isPaused(profile, today)
  const stats = prayerStats(profile, logs)
  const active = habits.filter((h) => h.status === 'active')
  const tried = new Set(habits.map((h) => h.deedId))
  const taken = new Set(active.map((h) => h.anchor))
  const activePractices = new Set(active.map((h) => deeds.find((d) => d.id === h.deedId)?.practice).filter(Boolean))

  const strength = (a: Anchor) => {
    const p = anchorPrayer(a)
    if (p) return paused ? 0 : stats[p].strength
    if (a === 'commute') return profile.routine.commute ? 0.8 : 0
    if (a === 'meal') return profile.routine.sharedMeals ? 0.9 : 0.6
    if (a === 'forenoon') return 0.4
    return 0.8
  }

  const ranked: Suggestion[] = []
  for (const deed of deeds) {
    if (deed.category === 'fard' || tried.has(deed.id) || (paused && !deed.duringPause)) continue
    const days = deed.practice ? logs.filter((l) => l.practices.includes(deed.practice!)).length : 0
    if (days >= ALREADY_HABIT_DAYS || (deed.practice && activePractices.has(deed.practice))) continue
    let anchor: Anchor | undefined
    let best = 0
    for (const a of deed.anchors) {
      const s = strength(a) - (taken.has(a) ? 0.15 : 0)
      if (s > best) { best = s; anchor = a }
    }
    if (!anchor) continue
    const p = anchorPrayer(anchor)
    const parts: [number, Reason | undefined][] = [
      [WEIGHT.ease * easeOf(deed), { code: 'ease', seconds: deed.steps[0]!.seconds }],
      // Only claim "you already do this" when the week's answers show it.
      [WEIGHT.anchor * best, p && stats[p].prayed ? { code: 'anchor', anchor, days: stats[p].prayed, of: stats[p].answered } : undefined],
      [days ? WEIGHT.sometimes : 0, { code: 'sometimes', days }],
      [deed.category === profile.priority ? WEIGHT.priority : 0, { code: 'priority' }],
    ]
    ranked.push({
      deed, anchor,
      score: parts.reduce((n, [w]) => n + w, 0),
      reasons: parts.filter(([w, r]) => w > 0 && r).sort((a, b) => b[0] - a[0]).map(([, r]) => r!),
    })
  }
  ranked.sort((a, b) => b.score - a.score || (a.deed.id < b.deed.id ? -1 : 1))

  const fard = paused ? undefined : fardSupport(stats, active, deeds)
  return fard ? [fard, ...ranked] : ranked
}

/** If any obligatory prayer was missed, support the one nearest to being steady before anything else. */
function fardSupport(stats: Record<Prayer, PrayerStat>, active: Habit[], deeds: Deed[]): Suggestion | undefined {
  const fardDeeds = deeds.filter((d) => d.category === 'fard')
  const supported = new Set(active.filter((h) => fardDeeds.some((d) => d.id === h.deedId)).map((h) =>
    // A before-sleep fard deed exists only for Fajr.
    anchorPrayer(h.anchor) ?? 'fajr'))
  const target = PRAYERS.filter((p) => stats[p].missed && !supported.has(p))
    .sort((a, b) => stats[a].missed / stats[a].answered - stats[b].missed / stats[b].answered)[0]
  if (!target) return
  const reasons: Reason[] = [{ code: 'fard', prayer: target, days: stats[target].prayed, of: stats[target].answered }]
  if (target === 'fajr') {
    const prep = fardDeeds.find((d) => d.anchors.includes('sleep'))
    if (prep) return { deed: prep, anchor: 'sleep', score: Infinity, reasons }
  }
  const anchor: Anchor = `adhan:${target}`
  const deed = fardDeeds.find((d) => d.anchors.includes(anchor))
  return deed && { deed, anchor, score: Infinity, reasons }
}

export const observeEnds = (p: Profile) => addDays(p.observeFrom, OBSERVE_DAYS)
