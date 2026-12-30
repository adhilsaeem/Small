import { useState } from 'react'
import { notice } from '../content/index.ts'
import type { Profile } from '../engine/types.ts'
import { useI18n, type Lang } from '../i18n/index.ts'
import { toDay } from '../lib/dates.ts'
import { db } from '../lib/db.ts'
import { NO_ADJUST } from '../lib/prayerTimes.ts'
import { DraftTag, Segmented } from '../ui.tsx'
import { DistrictField, RoutineFields } from './Routine.tsx'

export function Setup({ setLang }: { setLang: (l: Lang) => void }) {
  const { t, lang, pick } = useI18n()
  const [step, setStep] = useState(0)
  const [p, setP] = useState<Pick<Profile, 'district' | 'routine' | 'priority' | 'pauseEnabled'>>({
    district: 'malappuram', pauseEnabled: false, priority: undefined,
    routine: { wake: '05:30', sleep: '22:30', commute: false, sharedMeals: false },
  })
  const fields = { value: p, onChange: (x: Partial<typeof p>) => setP({ ...p, ...x }) }
  const hadith = notice('opening-hadith')
  const start = async () => {
    // Asks the browser not to clear the log when space runs low. Fine if it declines.
    navigator.storage?.persist?.().catch(() => {})
    await db.profile.put({ id: 'me', lang, ...p, pauses: [], observeFrom: toDay(new Date()), adjust: NO_ADJUST })
  }
  if (step === 0) return (
    <main className="screen setup">
      <Segmented label="Language" value={lang} options={[{ value: 'ml', label: 'മലയാളം' }, { value: 'en', label: 'English' }]} onChange={(l) => l && setLang(l)} />
      <h1>{t('app.name')}</h1>
      {hadith && <blockquote><p>{pick(hadith.text)}</p><footer>{hadith.source} <DraftTag of={hadith} /></footer></blockquote>}
      <p>{t('setup.how')}</p>
      <DistrictField {...fields} />
      <button className="primary" onClick={() => { setStep(1); scrollTo(0, 0) }}>{t('common.next')}</button>
      <p className="quiet">{t('setup.private')}</p>
    </main>
  )
  return (
    <main className="screen setup">
      <h1>{t('setup.routine')}</h1>
      <RoutineFields {...fields} />
      <button className="primary" onClick={start}>{t('setup.start')}</button>
      <button className="plain" onClick={() => setStep(0)}>{t('common.back')}</button>
    </main>
  )
}
