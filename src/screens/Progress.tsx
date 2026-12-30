import { deedById } from '../content/index.ts'
import { WINDOW, isResting } from '../engine/progress.ts'
import { isPaused } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { addDays } from '../lib/dates.ts'
import { stopHabit, toggleDone, useStore } from '../store.ts'

export function Progress() {
  const { t, pick, anchor, lang } = useI18n()
  const { profile, habits, done, today } = useStore()
  const active = habits.flatMap((h) => { const deed = deedById(h.deedId); return h.status === 'active' && deed ? [{ h, deed }] : [] })
  const date = (d: string) => new Intl.DateTimeFormat(lang === 'ml' ? 'ml-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'))
  return (
    <main className="screen">
      <h1>{t('progress.title')}</h1>
      <p className="quiet">{active.length ? t('progress.edit') : t('progress.empty')}</p>
      {active.map(({ h, deed }) => {
        const days = Array.from({ length: WINDOW }, (_, i) => addDays(today, i - WINDOW + 1)).filter((d) => d >= h.startedOn)
        const did = done.get(h.id) ?? new Set()
        const counted = days.filter((d) => did.has(d) || !isResting(profile, deed, d))
        return (
          <article className="habit" key={h.id}>
            <p className="moment">{anchor(h.anchor, isPaused(profile, today))}</p>
            <p className="action">{pick(deed.steps[h.level]!.action)}</p>
            <div className="grains two-week">
              {days.map((d) => {
                const on = did.has(d)
                const rest = !on && isResting(profile, deed, d)
                const label = `${date(d)}: ${t(on ? 'today.done' : rest ? 'progress.rest' : 'progress.notDone')}`
                const cls = `${on ? 'full' : ''} ${rest ? 'rest' : ''} ${d === today ? 'now' : ''}`
                return d >= addDays(today, -1) && !rest
                  ? <button key={d} aria-pressed={on} aria-label={label} onClick={() => toggleDone(h.id, d, on)}><i className={cls} /></button>
                  : <span key={d} role="img" aria-label={label}><i className={cls} /></span>
              })}
            </div>
            <p className="quiet">{t('progress.count', { n: counted.filter((d) => did.has(d)).length, of: counted.length })}</p>
            <button className="plain" onClick={() => confirm(t('progress.stopAsk')) && stopHabit(h.id)}>{t('progress.stop')}</button>
          </article>
        )
      })}
    </main>
  )
}
