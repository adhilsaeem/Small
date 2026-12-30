import { useState } from 'react'
import { notice } from '../content/index.ts'
import { PRAYERS } from '../content/schema.ts'
import type { Profile } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { clearAll, exportBackup, importBackup } from '../lib/db.ts'
import { dailyReminder } from '../lib/ics.ts'
import { clock, prayerTimes } from '../lib/prayerTimes.ts'
import { saveProfile, setPaused, useStore } from '../store.ts'
import { NoticeText, Segmented, download } from '../ui.tsx'
import { DistrictField, RoutineFields } from './Routine.tsx'

const halfHourBefore = (hm: string) => {
  const m = (Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)) + 1410) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function Settings() {
  const { t, prayer } = useI18n()
  const { profile, today, now } = useStore()
  const [time, setTime] = useState(halfHourBefore(profile.routine.sleep))
  const [message, setMessage] = useState('')
  const times = prayerTimes(now, profile.district, profile.adjust)
  const save = async (x: Partial<Profile>) => {
    // Hiding the pause setting must also end a running pause, or it could never be switched off.
    if (x.pauseEnabled === false) await setPaused(profile, today, false)
    await saveProfile(x)
  }
  const adjust = (p: (typeof PRAYERS)[number], by: number) =>
    save({ adjust: { ...profile.adjust, [p]: Math.max(-30, Math.min(30, profile.adjust[p] + by)) } })
  const restore = async (file?: File) => {
    if (!file || !confirm(t('settings.importAsk'))) return
    try { await importBackup(await file.text()); setMessage(t('settings.imported')) } catch { setMessage(t('settings.importBad')) }
  }
  return (
    <main className="screen">
      <h1>{t('tab.settings')}</h1>
      <Segmented label="Language" value={profile.lang} options={[{ value: 'ml', label: 'മലയാളം' }, { value: 'en', label: 'English' }]} onChange={(lang) => lang && save({ lang })} />
      <section>
        <h2>{t('settings.times')}</h2>
        <DistrictField value={profile} onChange={save} />
        <p className="quiet">{t('settings.timesHint')}</p>
        <ul className="times">{PRAYERS.map((p) => (
          <li key={p}><span>{prayer(p)}</span><b>{clock(times[p])}</b>
            <button aria-label={t('settings.earlier', { p: prayer(p) })} onClick={() => adjust(p, -1)}>−</button>
            <output>{profile.adjust[p] > 0 ? '+' : ''}{profile.adjust[p]}</output>
            <button aria-label={t('settings.later', { p: prayer(p) })} onClick={() => adjust(p, 1)}>+</button></li>
        ))}</ul>
      </section>
      <section><h2>{t('setup.routine')}</h2><RoutineFields value={profile} onChange={save} /></section>
      <section>
        <h2>{t('settings.reminder')}</h2>
        <p className="quiet">{t('settings.reminderHint')}</p>
        <label className="field"><span>{t('settings.reminderTime')}</span><input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} /></label>
        <button className="secondary" onClick={() => download('cheriya-amal.ics', 'text/calendar', dailyReminder(t('settings.reminderTitle'), today, time, now))}>{t('settings.reminderAdd')}</button>
      </section>
      <section>
        <h2>{t('settings.observe')}</h2>
        <p className="quiet">{t('settings.observeHint')}</p>
        <button className="secondary" onClick={() => save({ observeFrom: today })}>{t('settings.observe')}</button>
      </section>
      <section>
        <h2>{t('settings.backup')}</h2>
        <p className="quiet">{t('settings.backupHint')}</p>
        <button className="secondary" onClick={async () => download(`cheriya-amal-${today}.json`, 'application/json', JSON.stringify(await exportBackup()))}>{t('settings.export')}</button>
        <label className="secondary file">{t('settings.import')}<input type="file" accept="application/json,.json" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = '' }} /></label>
        <p role="status">{message}</p>
        <button className="plain danger" onClick={() => confirm(t('settings.deleteAsk')) && clearAll()}>{t('settings.delete')}</button>
      </section>
      <section><h2>{t('settings.about')}</h2><p>{t('setup.private')}</p><NoticeText n={notice('not-fatwa')} /></section>
    </main>
  )
}
