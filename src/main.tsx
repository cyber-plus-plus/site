import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts (unicode-range subsets: browsers only download what a page uses)
import '@fontsource-variable/space-grotesk/wght.css'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'

import './styles/tokens.css'
import './styles/base.css'

import { I18nProvider } from './i18n/I18nProvider'
import { ThemeProvider } from './theme/ThemeProvider'
import { missingConfig } from './config/site'
import App from './App'
// last on purpose: it re-colours the component styles loaded with App
import './styles/world.css'

if (import.meta.env.DEV) {
  const missing = missingConfig()
  if (missing.length) {
    console.info(`[cyber++] Placeholder config still to fill in (src/config/site.ts):\n  • ${missing.join('\n  • ')}`)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ThemeProvider>
  </StrictMode>,
)
