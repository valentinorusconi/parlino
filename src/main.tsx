import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './base.css'
import { App } from './App'
import { registerWorker } from './offline'
import { flushReports } from './outbox'

createRoot(document.getElementById('root')!).render(<App />)
registerWorker()
void flushReports()
window.addEventListener('online', () => void flushReports())
