import { createRoot } from 'react-dom/client'
import { getLocale, setLocale } from './i18n'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './ui/style.css'
import { App } from './ui/App'

setLocale(getLocale())
createRoot(document.getElementById('root')!).render(<App />)
