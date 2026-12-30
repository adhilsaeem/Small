import type { Deed } from '../content/schema.ts'
import { addDays, type Day } from '../lib/dates.ts'
import { isPaused, type Habit, type Profile } from './types.ts'

export const WINDOW = 14
export const GROW_AT = 12
export const SHRINK_BELOW = 5
export const MAX_ACTIVE = 3

/** Is this habit resting today because of a pause? Resting days are never counted as missed. */
export const isResting = (profile: Profile, deed: Deed, day: Day) => !deed.duringPause && isPaused(profile, day)

export type Verdict =
  | { kind: 'steady'; done: number; of: number }
  | { kind: 'grow'; done: number; of: number; canLevelUp: boolean; canAdd: boolean }
  | { kind: 'shrink'; done: number; of: number; canLevelDown: boolean }

export function evaluate(profile: Profile, habit: Habit, deed: Deed, doneDays: Set<Day>, activeCount: number, today: Day): Verdict {
  let done = 0
  let of = 0
  for (let day = today; day >= habit.windowStart && of < WINDOW; day = addDays(day, -1)) {
    const did = doneDays.has(day)
    // Today is not over, and the first day may have started after its moment had passed.
    if (!did && (day === today || day === habit.startedOn || isResting(profile, deed, day))) continue
    of++
    if (did) done++
  }
  if (of < WINDOW) return { kind: 'steady', done, of }
  if (done >= GROW_AT) {
    const canLevelUp = habit.level < deed.steps.length - 1
    const canAdd = activeCount < MAX_ACTIVE
    return canLevelUp || canAdd ? { kind: 'grow', done, of, canLevelUp, canAdd } : { kind: 'steady', done, of }
  }
  if (done < SHRINK_BELOW) return { kind: 'shrink', done, of, canLevelDown: habit.level > 0 }
  return { kind: 'steady', done, of }
}
