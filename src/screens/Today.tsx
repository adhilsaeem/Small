import { useState } from 'react'
import { deedById, notice } from '../content/index.ts'
import { anchorPrayer, type Anchor, type Deed } from '../content/schema.ts'
import { MAX_ACTIVE, evaluate, isResting } from '../engine/progress.ts'
import { isPaused, type Habit } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { addDays } from '../lib/dates.ts'
import { clock, prayerTimes } from '../lib/prayerTimes.ts'
import { changeHabit, stopHabit, toggleDone, useStore } from '../store.ts'
import { DeedDetails, NoticeText } from '../ui.tsx'
import { PauseToggle } from './CheckIn.tsx'

const minutes = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3))

export function Today({ onAdd }: { onAdd: () => void }) {
  const { t } = useI18n()
  const { profile, habits, today, now } = useStore()
  const times = prayerTimes(now, profile.district, profile.adjust)
  const order = (a: Anchor) => {
    const p = anchorPrayer(a)
    if (p) return times[p].getHours() * 60 + times[p].getMinutes() + (a.startsWith('after') ? 2 : a.startsWith('before') ? 1 : 0)
    return { wake: minutes(profile.routine.wake), leaving: 510, commute: 515, forenoon: 600, meal: 780, home: 1050, sleep: 1500 }[a as 'wake']
  }
  const active = habits
    .flatMap((h) => { const deed = deedById(h.deedId); return h.status === 'active' && deed ? [{ h, deed }] : [] })
    .sort((a, b) => order(a.h.anchor) - order(b.h.anchor))
  const allResting = active.every(({ deed }) => isResting(profile, deed, today))
  return (
    <main className="screen">
      <h1>{t('today.title')}</h1>
      <PauseToggle />
      {active.map(({ h, deed }) => {
        const p = anchorPrayer(h.anchor)
        return <HabitCard key={h.id} habit={h} deed={deed} activeCount={active.length} time={p && clock(times[p])} onAdd={onAdd} />
      })}
      {allResting && active.length < MAX_ACTIVE && <button className="secondary" onClick={onAdd}>{t('today.addPause')}</button>}
    </main>
  )
}

function HabitCard({ habit, deed, activeCount, time, onAdd }: { habit: Habit; deed: Deed; activeCount: number; time?: string; onAdd: () => void }) {
  const { t, pick, anchor } = useI18n()
  const { profile, done, today } = useStore()
  const paused = isPaused(profile, today)
  const days = done.get(habit.id) ?? new Set()
  const isDone = days.has(today)
  const yesterday = addDays(today, -1)
  const missedYesterday = habit.startedOn < yesterday && !days.has(yesterday) && !isResting(profile, deed, yesterday)
  if (isResting(profile, deed, today)) return (
    <article className="habit resting"><p className="action">{pick(deed.steps[habit.level]!.action)}</p><p className="quiet">{t('today.resting')}</p></article>
  )
  const verdict = evaluate(profile, habit, deed, days, activeCount, today)
  return (
    <article className={`habit ${isDone ? 'is-done' : ''}`}>
      <div className="habit-main">
        <div>
          <p className="moment">{anchor(habit.anchor, paused)}{time && <span> · {time}</span>}</p>
          <p className="action">{pick(deed.steps[habit.level]!.action)}</p>
        </div>
        <button className="tick" aria-pressed={isDone} aria-label={isDone ? t('today.done') : t('today.markDone')} onClick={() => toggleDone(habit.id, today, isDone)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </button>
      </div>
      <p className="habit-note" role="status">{isDone ? t('today.praise') : missedYesterday ? t('today.continue') : ''}</p>
      <DeedDetails deed={deed} />
      {deed.category === 'fard' && <NoticeText n={notice('all-five-obligatory')} />}
      {!paused && verdict.kind === 'grow' && (
        <div className="decide">
          <h2>{t('grow.title', { n: verdict.done, of: verdict.of })}</h2>
          {verdict.canLevelUp && <button className="secondary" onClick={() => changeHabit(habit.id, today, { level: habit.level + 1 })}>
            {t('grow.levelUp', { x: pick(deed.steps[habit.level + 1]!.action) })}</button>}
          {verdict.canAdd && <button className="secondary" onClick={onAdd}>{t('grow.add')}</button>}
          <button className="plain" onClick={() => changeHabit(habit.id, today)}>{t('grow.keep')}</button>
        </div>
      )}
      {!paused && verdict.kind === 'shrink' && <Shrink habit={habit} deed={deed} verdict={verdict} />}
    </article>
  )
}

function Shrink({ habit, deed, verdict }: { habit: Habit; deed: Deed; verdict: { done: number; of: number; canLevelDown: boolean } }) {
  const { t, pick, anchor } = useI18n()
  const { profile, today } = useStore()
  const [to, setTo] = useState('')
  const fard = deed.category === 'fard'
  const paused = isPaused(profile, today)
  const others = fard ? [] : deed.anchors.filter((a) => a !== habit.anchor && (a !== 'commute' || profile.routine.commute))
  const n = { n: verdict.done, of: verdict.of }
  return (
    <div className="decide">
      {!fard && <h2>{t('shrink.title')}</h2>}
      <p>{t(fard ? 'shrink.fard' : 'shrink.body', n)}</p>
      {verdict.canLevelDown && <button className="secondary" onClick={() => changeHabit(habit.id, today, { level: habit.level - 1 })}>
        {t('shrink.levelDown', { x: pick(deed.steps[habit.level - 1]!.action) })}</button>}
      {others.length > 0 && <label className="field"><span>{t('shrink.move')}</span>
        <select value={to} onChange={(e) => { setTo(e.target.value); changeHabit(habit.id, today, { anchor: e.target.value as Anchor }) }}>
          <option value="" disabled>{anchor(habit.anchor, paused)}</option>
          {others.map((a) => <option key={a} value={a}>{anchor(a, paused)}</option>)}
        </select></label>}
      {!fard && <button className="secondary" onClick={() => stopHabit(habit.id)}>{t('shrink.swap')}</button>}
      <button className="plain" onClick={() => changeHabit(habit.id, today)}>{t('grow.keep')}</button>
    </div>
  )
}
