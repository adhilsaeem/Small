export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type Prayer = (typeof PRAYERS)[number]

export const CATEGORIES = ['fard', 'salah', 'dhikr', 'quran', 'character', 'charity'] as const
export type Category = (typeof CATEGORIES)[number]

/** Things the user ticks during the observation week. A deed may point at one. */
export const PRACTICES = [
  'rawatib', 'witr', 'duha', 'adhkar', 'swalath', 'sleepdua', 'quran',
  'sadaqah', 'salam', 'parents', 'tongue',
] as const
export type Practice = (typeof PRACTICES)[number]

export const ROUTINE_ANCHORS = ['wake', 'sleep', 'meal', 'leaving', 'commute', 'home', 'forenoon'] as const
export type RoutineAnchor = (typeof ROUTINE_ANCHORS)[number]
/** The moment a deed is attached to: "after Maghrib", "at the Asr adhan", "before sleep". */
export type Anchor = RoutineAnchor | `after:${Prayer}` | `before:${Prayer}` | `adhan:${Prayer}`

export interface Text { ml: string; en: string }
export interface Review { status: 'draft' | 'approved'; reviewer?: string; reviewedOn?: string; note?: string }

export interface Step { seconds: number; action: Text }
export interface Deed extends Review {
  id: string
  category: Category
  difficulty: 1 | 2 | 3
  practice?: Practice
  anchors: Anchor[]
  /** Smallest first. The user always starts at steps[0]. */
  steps: Step[]
  arabic?: string
  meaning?: Text
  source: string
  needsWudu?: boolean
  /** May this be suggested and counted during menstruation or postnatal bleeding? */
  duringPause: boolean
}
export interface Notice extends Review { id: string; text: Text; source?: string }

export const anchorPrayer = (a: Anchor): Prayer | undefined =>
  a.includes(':') ? (a.split(':')[1] as Prayer) : undefined

const isAnchor = (a: string) =>
  (ROUTINE_ANCHORS as readonly string[]).includes(a) ||
  /^(after|before|adhan):(fajr|dhuhr|asr|maghrib|isha)$/.test(a)

/** Structural problems in the content files; an empty list means they are well formed. */
export function contentProblems(deeds: Deed[], notices: Notice[]): string[] {
  const out: string[] = []
  const ids = new Set<string>()
  const text = (where: string, t?: Text) => {
    if (!t?.ml?.trim() || !t?.en?.trim()) out.push(`${where}: Malayalam or English text missing`)
  }
  const review = (r: Review & { id: string }) => {
    if (r.status !== 'draft' && r.status !== 'approved') out.push(`${r.id}: unknown status`)
    if (r.status === 'approved' && (!r.reviewer?.trim() || !/^\d{4}-\d\d-\d\d$/.test(r.reviewedOn ?? '')))
      out.push(`${r.id}: approved without reviewer and date (YYYY-MM-DD)`)
  }
  for (const d of deeds) {
    if (ids.has(d.id)) out.push(`${d.id}: duplicate id`)
    ids.add(d.id)
    if (!CATEGORIES.includes(d.category)) out.push(`${d.id}: unknown category`)
    if (d.practice && !PRACTICES.includes(d.practice)) out.push(`${d.id}: unknown practice`)
    if (!d.anchors.length || !d.anchors.every(isAnchor)) out.push(`${d.id}: bad anchors`)
    if (!d.steps.length) out.push(`${d.id}: no steps`)
    d.steps.forEach((s, i) => {
      text(`${d.id} step ${i + 1}`, s.action)
      if (i && s.seconds < d.steps[i - 1]!.seconds) out.push(`${d.id}: step ${i + 1} is smaller than the one before`)
    })
    if (d.meaning) text(`${d.id} meaning`, d.meaning)
    if (!d.source?.trim()) out.push(`${d.id}: no source`)
    if (d.category === 'fard' && d.duringPause) out.push(`${d.id}: fard deed cannot be active during a pause`)
    review(d)
  }
  for (const n of notices) { text(n.id, n.text); review(n) }
  return out
}

export const MIN_APPROVED = 12
/** What still blocks a public release. */
export function releaseProblems(deeds: Deed[], notices: Notice[]): string[] {
  const ok = deeds.filter((d) => d.status === 'approved')
  const out: string[] = []
  if (ok.length < MIN_APPROVED) out.push(`only ${ok.length} approved deeds, at least ${MIN_APPROVED} needed`)
  for (const d of deeds) if (d.category === 'fard' && d.status !== 'approved') out.push(`obligatory-prayer deed "${d.id}" is not approved`)
  if (ok.filter((d) => d.duringPause && d.anchors.some((a) => !a.includes(':'))).length < 3)
    out.push('fewer than 3 approved deeds are usable during a pause')
  for (const n of notices) if (n.status !== 'approved') out.push(`text "${n.id}" is not approved`)
  return out
}
