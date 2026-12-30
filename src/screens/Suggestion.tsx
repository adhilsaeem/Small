import { useState } from 'react'
import { deeds, notice } from '../content/index.ts'
import { anchorPrayer, type Anchor } from '../content/schema.ts'
import { observation, suggest, type Reason } from '../engine/suggest.ts'
import { isPaused } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { startHabit, useStore } from '../store.ts'
import { DeedDetails, NoticeText } from '../ui.tsx'
import { PauseToggle } from './CheckIn.tsx'

export function Suggestion({ onClose }: { onClose?: () => void }) {
  const { t, pick, anchor: anchorText, prayer, duration } = useI18n()
  const { profile, logs, habits, today } = useStore()
  const [chosen, setChosen] = useState<string>()
  const [moved, setMoved] = useState<Anchor>()
  const paused = isPaused(profile, today)
  const options = suggest(profile, observation(profile, logs, today).logs, habits, deeds, today).slice(0, 3)
  const s = options.find((o) => o.deed.id === chosen) ?? options[0]
  if (!s) return (
    <main className="screen"><PauseToggle /><p>{t('suggest.none')}</p>
      {onClose && <button className="secondary" onClick={onClose}>{t('common.back')}</button>}</main>
  )
  const anchor = moved ?? s.anchor
  const fard = s.deed.category === 'fard'
  const moments = s.deed.anchors.filter((a) => (!paused || !anchorPrayer(a)) && (a !== 'commute' || profile.routine.commute))
  const say = (r: Reason) => {
    switch (r.code) {
      case 'ease': return t('suggest.ease', { t: duration(r.seconds) })
      case 'anchor': return moved ? '' : t('suggest.anchor', { p: prayer(anchorPrayer(r.anchor)!), n: r.days, of: r.of })
      case 'sometimes': return t('suggest.sometimes', { n: r.days })
      case 'priority': return t('suggest.priority')
      case 'fard': return t('suggest.fard', { p: prayer(r.prayer), n: r.days, of: r.of })
    }
  }
  return (
    <main className="screen">
      <h1>{t('suggest.title')}</h1>
      <PauseToggle />
      <article className="offer">
        <p className="moment">{anchorText(anchor, paused)}</p>
        <p className="action">{pick(s.deed.steps[0]!.action)}</p>
        <DeedDetails deed={s.deed} />
        {!fard && moments.length > 1 && (
          <label className="field"><span>{t('suggest.when')}</span>
            <select value={anchor} onChange={(e) => setMoved(e.target.value as Anchor)}>
              {moments.map((a) => <option key={a} value={a}>{anchorText(a, paused)}</option>)}
            </select></label>
        )}
        <h2>{t('suggest.why')}</h2>
        <ul className="why">{s.reasons.map((r) => [r.code, say(r)]).filter(([, x]) => x).map(([k, x]) => <li key={k}>{x}</li>)}</ul>
        {fard && <NoticeText n={notice('all-five-obligatory')} />}
        <button className="primary" onClick={async () => { await startHabit(s.deed, anchor, today); onClose?.(); scrollTo(0, 0) }}>{t('suggest.accept')}</button>
      </article>
      {options.length > 1 && <section>
        <h2>{t('suggest.others')}</h2>
        {options.filter((o) => o !== s).map((o) => (
          <button className="option" key={o.deed.id + o.anchor} onClick={() => { setChosen(o.deed.id); setMoved(undefined); scrollTo(0, 0) }}>
            <small>{anchorText(o.anchor, paused)}</small>{pick(o.deed.steps[0]!.action)}
          </button>
        ))}
      </section>}
      {onClose && <button className="plain" onClick={onClose}>{t('common.cancel')}</button>}
    </main>
  )
}
