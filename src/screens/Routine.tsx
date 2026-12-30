import type { Category } from '../content/schema.ts'
import type { Profile } from '../engine/types.ts'
import { useI18n } from '../i18n/index.ts'
import { DISTRICTS } from '../lib/prayerTimes.ts'
import { Check, Segmented } from '../ui.tsx'

type P = Pick<Profile, 'district' | 'routine' | 'priority' | 'pauseEnabled'>
export interface FieldsProps { value: P; onChange: (v: Partial<P>) => void }

export function DistrictField({ value, onChange }: FieldsProps) {
  const { t, pick } = useI18n()
  return (
    <label className="field">
      <span>{t('setup.district')}</span>
      <select value={value.district} onChange={(e) => onChange({ district: e.target.value })}>
        {Object.entries(DISTRICTS).map(([id, d]) => <option key={id} value={id}>{pick(d)}</option>)}
      </select>
      <small>{t('setup.districtWhy')}</small>
    </label>
  )
}

export function RoutineFields({ value, onChange }: FieldsProps) {
  const { t } = useI18n()
  const r = value.routine
  const set = (x: Partial<P['routine']>) => onChange({ routine: { ...r, ...x } })
  const cats: Exclude<Category, 'fard'>[] = ['salah', 'dhikr', 'quran', 'character', 'charity']
  return (
    <>
      <div className="pair">
        <label className="field"><span>{t('setup.wake')}</span>
          <input type="time" value={r.wake} onChange={(e) => e.target.value && set({ wake: e.target.value })} /></label>
        <label className="field"><span>{t('setup.sleep')}</span>
          <input type="time" value={r.sleep} onChange={(e) => e.target.value && set({ sleep: e.target.value })} /></label>
      </div>
      <Check checked={r.commute} onChange={(commute) => set({ commute })}>{t('setup.commute')}</Check>
      <Check checked={r.sharedMeals} onChange={(sharedMeals) => set({ sharedMeals })}>{t('setup.meals')}</Check>
      <div className="field"><span>{t('setup.priority')}</span>
        <Segmented label={t('setup.priority')} value={value.priority} clearable
          options={cats.map((c) => ({ value: c as Category, label: t(`cat.${c}`) }))} onChange={(priority) => onChange({ priority })} />
      </div>
      <Check checked={value.pauseEnabled} onChange={(pauseEnabled) => onChange({ pauseEnabled })}>{t('setup.pause')}</Check>
    </>
  )
}
