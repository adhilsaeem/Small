import { createContext, useContext } from 'react'
import { anchorPrayer, type Anchor, type Prayer, type Text } from '../content/schema.ts'
import en from './en.json'
import ml from './ml.json'

export type Lang = 'ml' | 'en'
export type Key = keyof typeof en
const TABLES: Record<Lang, Record<Key, string>> = { ml, en }

export function translator(lang: Lang) {
  const t = (key: Key, vars: Record<string, string | number> = {}) =>
    TABLES[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
  return {
    lang, t,
    pick: (x: Text) => x[lang],
    prayer: (p: Prayer) => t(`prayer.${p}`),
    /** While prayers are paused, "after Maghrib prayer" is worded as "at Maghrib time". */
    anchor: (a: Anchor, paused = false) => {
      const p = anchorPrayer(a)
      if (!p) return t(`anchor.${a}` as Key)
      return t(paused ? 'anchor.at' : (`anchor.${a.split(':')[0]}` as Key), { p: t(`prayer.${p}`) })
    },
    duration: (s: number) => (s < 60 ? t('time.seconds', { n: s }) : t('time.minutes', { n: Math.round(s / 60) })),
  }
}
export type I18n = ReturnType<typeof translator>
export const I18nContext = createContext<I18n>(translator('ml'))
export const useI18n = () => useContext(I18nContext)
