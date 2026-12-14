// Шрифт Mona Sans лежить усередині апки (а не з інтернету), тому працює й офлайн
import '@fontsource-variable/mona-sans'
// Точка входу: тут React «монтує» апку в <div id="root"> з index.html
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
