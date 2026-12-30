import { useState } from 'react'
import { notice } from '../content/index.ts'
import { PRACTICES, PRAYERS, type Practice } from '../content/schema.ts'
import { MIN_LOGGED, OBSERVE_DAYS, observation } from '../engine/suggest.ts'
import { isPaused, type DayLog, type PrayerStatus } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { addDays, type Day } from '../lib/dates.ts'
import { db } from '../lib/db.ts'
import { clock, prayerTimes } from '../lib/prayerTimes.ts'
import { setPaused, useStore } from '../store.ts'
import { Check, NoticeText, Segmented } from '../ui.tsx'

const STATUSES: PrayerStatus[] = ['jamaah', 'ontime', 'late', 'missed']
const WITH_PRAYER: Practice[] = ['rawatib', 'witr', 'duha', 'adhkar', 'quran']

export function PauseToggle() {
  const { t } = useI18n()
  const { profile, today } = useStore()
  if (!profile.pauseEnabled) return null
  const on = isPaused(profile, today)
  return <>
    <Check checked={on} onChange={(v) => setPaused(profile, today, v)}>{t('pause.on')}</Check>
    {on && <NoticeText n={notice('pause-info')} />}
  </>
}

export function CheckIn() {
  const { t } = useI18n()
  const { profile, logs, today } = useStore()
  const [day, setDay] = useState<Day>(today)
  const yesterday = addDays(today, -1)
  const shown = day === yesterday && yesterday >= profile.observeFrom ? yesterday : today
  const seen = observation(profile, logs, today)
  const logged = new Set(seen.logs.map((l) => l.date))
  return (
    <main className="screen">
      <header>
        <p className="quiet">{seen.dayNumber <= OBSERVE_DAYS ? t('check.day', { n: seen.dayNumber }) : t('check.needMore', { n: MIN_LOGGED - logged.size })}</p>
        <div className="grains" role="img" aria-label={t('check.logged', { n: logged.size })}>
          {Array.from({ length: Math.max(OBSERVE_DAYS, seen.dayNumber) }, (_, i) => addDays(profile.observeFrom, i)).slice(-OBSERVE_DAYS).map((d) =>
            <i key={d} className={`${logged.has(d) ? 'full' : ''} ${d === today ? 'now' : ''}`} />)}
        </div>
        <h1>{shown === today ? t('check.title') : t('check.titleYesterday')}</h1>
        <p>{t('check.intro')}</p>
      </header>
      {yesterday >= profile.observeFrom && (
        <Segmented label={t('check.title')} value={shown === today ? 'today' : 'yesterday'} onChange={(v) => setDay(v === 'yesterday' ? yesterday : today)}
          options={[{ value: 'yesterday', label: t('check.yesterday') }, { value: 'today', label: t('check.today') }]} />
      )}
      {shown === today && <PauseToggle />}
      <DayForm key={shown} day={shown} saved={logs.find((l) => l.date === shown)} />
    </main>
  )
}

function DayForm({ day, saved }: { day: Day; saved?: DayLog }) {
  const { t, prayer } = useI18n()
  const { profile, today, now } = useStore()
  const [log, setLog] = useState<DayLog>(saved ?? { date: day, prayers: {}, practices: [] })
  const [editing, setEditing] = useState(!saved)
  const paused = isPaused(profile, day)
  if (!editing) return (
    <section className="saved" role="status">
      <h2>{t('check.saved')}</h2>
      {day === today && <p>{t('check.savedHint')}</p>}
      <button className="secondary" onClick={() => setEditing(true)}>{t('check.edit')}</button>
    </section>
  )
  const times = prayerTimes(now, profile.district, profile.adjust)
  const practices = PRACTICES.filter((x) => !paused || !WITH_PRAYER.includes(x))
  const empty = !paused && !Object.keys(log.prayers).length && !log.practices.length
  const save = async () => {
    await db.logs.put(paused ? { date: day, prayers: {}, practices: log.practices.filter((x) => practices.includes(x)) } : log)
    setEditing(false)
    scrollTo(0, 0)
  }
  return (
    <>
      {!paused && <section>
        <h2>{t('check.prayers')}</h2>
        {PRAYERS.map((p) => (
          <div className="prayer" key={p}>
            <h3>{prayer(p)}</h3>
            {day === today && now < times[p]
              ? <p className="quiet">{t('check.later', { t: clock(times[p]) })}</p>
              : <Segmented label={prayer(p)} value={log.prayers[p]} clearable options={STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
                  onChange={(s) => {
                    const { [p]: _, ...rest } = log.prayers
                    setLog({ ...log, prayers: s ? { ...rest, [p]: s } : rest })
                  }} />}
          </div>
        ))}
      </section>}
      <section>
        <h2>{t('check.others')}</h2>
        <p className="quiet">{t('check.othersHint')}</p>
        <div className="chips">
          {practices.map((x) => {
            const on = log.practices.includes(x)
            return <button type="button" key={x} aria-pressed={on}
              onClick={() => setLog({ ...log, practices: on ? log.practices.filter((y) => y !== x) : [...log.practices, x] })}>{t(`practice.${x}`)}</button>
          })}
        </div>
      </section>
      <div className="stickybar">
        {empty && <p className="quiet">{t('check.empty')}</p>}
        <button className="primary" disabled={empty} onClick={save}>{t('check.save')}</button>
      </div>
    </>
  )
}
