import { useEffect, useMemo, useState } from 'react'
import { deedById } from './content/index.ts'
import { observation } from './engine/suggest.ts'
import { I18nContext, translator, type Lang } from './i18n/index.ts'
import { CheckIn } from './screens/CheckIn.tsx'
import { Progress } from './screens/Progress.tsx'
import { Settings } from './screens/Settings.tsx'
import { Setup } from './screens/Setup.tsx'
import { Suggestion } from './screens/Suggestion.tsx'
import { Today } from './screens/Today.tsx'
import { StoreContext, useStoreData, type Store } from './store.ts'

const TABS = ['today', 'progress', 'settings'] as const

export function App() {
  const store = useStoreData()
  const [setupLang, setSetupLang] = useState<Lang>('ml')
  const lang = store?.profile.lang ?? setupLang
  const i18n = useMemo(() => translator(lang), [lang])
  // Remembered so that setup stays in the same language after everything is deleted.
  useEffect(() => { document.documentElement.lang = lang; setSetupLang(lang) }, [lang])
  if (store === undefined) return null
  return (
    <I18nContext value={i18n}>
      {import.meta.env.MODE !== 'production' && <p className="trial" role="note">{i18n.t('app.trial')}</p>}
      {store ? <StoreContext value={store}><Main store={store} t={i18n.t} /></StoreContext> : <Setup setLang={setSetupLang} />}
    </I18nContext>
  )
}

function Main({ store, t }: { store: Store; t: ReturnType<typeof translator>['t'] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('today')
  const [adding, setAdding] = useState(false)
  const { ready } = observation(store.profile, store.logs, store.today)
  const hasHabit = store.habits.some((h) => h.status === 'active' && deedById(h.deedId))
  const home = adding ? <Suggestion onClose={() => setAdding(false)} />
    : <>{hasHabit && <Today onAdd={() => { setAdding(true); scrollTo(0, 0) }} />}{!ready ? <CheckIn key={store.today} /> : !hasHabit && <Suggestion />}</>
  return (
    <>
      {tab === 'today' ? home : tab === 'progress' ? <Progress /> : <Settings />}
      <nav>{TABS.map((x) => (
        <button key={x} aria-current={tab === x ? 'page' : undefined} onClick={() => { setTab(x); setAdding(false); scrollTo(0, 0) }}>{t(`tab.${x}`)}</button>
      ))}</nav>
    </>
  )
}
