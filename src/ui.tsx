import type { ReactNode } from 'react'
import type { Deed, Notice } from './content/schema.ts'
import { useI18n } from './i18n/index.ts'

export const DraftTag = ({ of }: { of?: { status: string } }) => {
  const { t } = useI18n()
  return of?.status === 'draft' ? <span className="draft">{t('common.draft')}</span> : null
}
export function NoticeText({ n }: { n?: Notice }) {
  const { pick } = useI18n()
  return n ? <p className="notice">{pick(n.text)} <DraftTag of={n} /></p> : null
}
export function DeedDetails({ deed }: { deed: Deed }) {
  const { t, pick } = useI18n()
  return (
    <div className="details">
      {deed.arabic && <p className="arabic" lang="ar" dir="rtl">{deed.arabic}</p>}
      {deed.meaning && <p className="meaning">{pick(deed.meaning)}</p>}
      <p className="source">{t('common.source', { x: deed.source })} <DraftTag of={deed} /></p>
    </div>
  )
}
export const Check = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
  <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>
)
export function Segmented<T extends string>({ label, value, options, onChange, clearable }: {
  label: string; value?: T; options: { value: T; label: string }[]; onChange: (v: T | undefined) => void; clearable?: boolean
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={value === o.value}
          onClick={() => onChange(clearable && value === o.value ? undefined : o.value)}>{o.label}</button>
      ))}
    </div>
  )
}
export function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
