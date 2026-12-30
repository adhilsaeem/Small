import type { Anchor, Category, Practice, Prayer } from '../content/schema.ts'
import type { Day } from '../lib/dates.ts'

export type PrayerStatus = 'jamaah' | 'ontime' | 'late' | 'missed'
export interface DayLog {
  date: Day
  /** A prayer left out was simply not answered. It is never treated as missed. */
  prayers: Partial<Record<Prayer, PrayerStatus>>
  practices: Practice[]
}
export interface Pause { from: Day; to?: Day }
export interface Profile {
  id: 'me'
  lang: 'ml' | 'en'
  district: string
  pauseEnabled: boolean
  pauses: Pause[]
  observeFrom: Day
  priority?: Category
  routine: { wake: string; sleep: string; commute: boolean; sharedMeals: boolean }
  /** Minutes added to each calculated time to match the local mosque. */
  adjust: Record<Prayer, number>
}
export interface Habit {
  id: string
  deedId: string
  anchor: Anchor
  level: number
  startedOn: Day
  /** Days before this do not count towards the next grow/shrink decision. */
  windowStart: Day
  status: 'active' | 'stopped'
}
export interface HabitDone { habitId: string; date: Day }

export const isPaused = (p: Pick<Profile, 'pauses'>, day: Day) =>
  p.pauses.some((x) => x.from <= day && (!x.to || day <= x.to))
