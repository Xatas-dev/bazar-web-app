import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
// Self-hosted so the PWA works offline: Onest for the interface, JetBrains Mono for figures
import '@fontsource-variable/onest'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
import './styles/tokens.css'
import './styles/global.css'
import { initializeTheme } from './store/themeStore'
import { initPwaInstall } from './lib/pwaInstall'
import { initPushClient } from './services/pushService'

// Инициализация темы до рендера, чтобы избежать мигания
initializeTheme()

// Must listen before React mounts: the install prompt event can fire very early
initPwaInstall()

// Answers the service worker (is a chat on screen, notification clicks) from the first paint
initPushClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
