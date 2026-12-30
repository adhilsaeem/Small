import Dexie, { type EntityTable, type Table } from 'dexie'
import type { DayLog, Habit, HabitDone, Profile } from '../engine/types.ts'

class AppDb extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  logs!: EntityTable<DayLog, 'date'>
  habits!: EntityTable<Habit, 'id'>
  done!: Table<HabitDone, [string, string]>
  constructor() {
    super('cheriya-amal')
    this.version(1).stores({ profile: 'id', logs: 'date', habits: 'id', done: '[habitId+date], habitId' })
  }
}
export const db = new AppDb()

export interface Backup { app: 'cheriya-amal'; version: 1; profile: Profile[]; logs: DayLog[]; habits: Habit[]; done: HabitDone[] }

export async function exportBackup(): Promise<Backup> {
  const [profile, logs, habits, done] = await Promise.all([db.profile.toArray(), db.logs.toArray(), db.habits.toArray(), db.done.toArray()])
  return { app: 'cheriya-amal', version: 1, profile, logs, habits, done }
}

const isDay = (x: unknown) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x)
export function isBackup(x: unknown): x is Backup {
  const b = x as Backup | null
  if (b?.app !== 'cheriya-amal' || b.version !== 1) return false
  if (![b.profile, b.logs, b.habits, b.done].every(Array.isArray)) return false
  const p = b.profile[0]
  return b.profile.length === 1 && p?.id === 'me' && (p.lang === 'ml' || p.lang === 'en') && isDay(p.observeFrom) &&
    Array.isArray(p.pauses) && !!p.routine && !!p.adjust &&
    b.logs.every((l) => isDay(l?.date) && !!l.prayers && Array.isArray(l.practices)) &&
    b.habits.every((h) => !!h?.id && !!h.deedId && !!h.anchor && Number.isInteger(h.level) && isDay(h.startedOn) && isDay(h.windowStart)) &&
    b.done.every((d) => !!d?.habitId && isDay(d.date))
}

/** Replaces everything, or changes nothing if the file is not a valid backup. */
export async function importBackup(json: string) {
  let data: unknown
  try { data = JSON.parse(json) } catch { throw new Error('bad-backup') }
  if (!isBackup(data)) throw new Error('bad-backup')
  await db.transaction('rw', db.profile, db.logs, db.habits, db.done, async () => {
    await clearAll()
    await db.profile.bulkAdd(data.profile)
    await db.logs.bulkAdd(data.logs)
    await db.habits.bulkAdd(data.habits)
    await db.done.bulkAdd(data.done)
  })
}
export const clearAll = () =>
  db.transaction('rw', db.profile, db.logs, db.habits, db.done, async () => {
    await Promise.all([db.profile.clear(), db.logs.clear(), db.habits.clear(), db.done.clear()])
  })
