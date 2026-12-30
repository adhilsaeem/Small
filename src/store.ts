import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useEffect, useState } from 'react'
import type { Anchor, Deed } from './content/schema.ts'
import type { DayLog, Habit, Profile } from './engine/types.ts'
import { addDays, toDay, type Day } from './lib/dates.ts'
import { db } from './lib/db.ts'

export interface Store { profile: Profile; logs: DayLog[]; habits: Habit[]; done: Map<string, Set<Day>>; today: Day; now: Date }

/** undefined while loading, null before setup. */
export function useStoreData(): Store | null | undefined {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])
  const data = useLiveQuery(async () => {
    const [profile, logs, habits, rows] = await Promise.all([db.profile.get('me'), db.logs.toArray(), db.habits.toArray(), db.done.toArray()])
    if (!profile) return null
    const done = new Map<string, Set<Day>>()
    for (const r of rows) done.set(r.habitId, (done.get(r.habitId) ?? new Set()).add(r.date))
    return { profile, logs, habits, done }
  })
  return data && { ...data, now, today: toDay(now) }
}
export const StoreContext = createContext<Store | null>(null)
export const useStore = () => useContext(StoreContext)!

export const saveProfile = (changes: Partial<Profile>) => db.profile.update('me', changes)

export function setPaused(p: Profile, today: Day, on: boolean) {
  const pauses = on
    ? [...p.pauses, { from: today }]
    : p.pauses.flatMap((x) => (x.to ? [x] : x.from < today ? [{ ...x, to: addDays(today, -1) }] : []))
  return saveProfile({ pauses })
}

export const startHabit = (deed: Deed, anchor: Anchor, today: Day) =>
  db.habits.add({ id: crypto.randomUUID(), deedId: deed.id, anchor, level: 0, startedOn: today, windowStart: today, status: 'active' })

/** Any decision starts a fresh 14-day window, so the same question is not asked again tomorrow. */
export const changeHabit = (id: string, today: Day, changes: Partial<Habit> = {}) =>
  db.habits.update(id, { windowStart: today, ...changes })
export const stopHabit = (id: string) => db.habits.update(id, { status: 'stopped' })

export const toggleDone = (habitId: string, date: Day, isDone: boolean) =>
  isDone ? db.done.delete([habitId, date]) : db.done.put({ habitId, date })
