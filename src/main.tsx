import '@fontsource/noto-sans-malayalam/malayalam-400.css'
import '@fontsource/noto-sans-malayalam/malayalam-600.css'
import '@fontsource/noto-sans-malayalam/latin-400.css'
import '@fontsource/noto-sans-malayalam/latin-600.css'
import '@fontsource/amiri/arabic-400.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)
