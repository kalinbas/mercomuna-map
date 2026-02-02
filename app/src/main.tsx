import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Note: StrictMode is disabled due to incompatibility with react-leaflet
// which causes "Map container is already initialized" error
createRoot(document.getElementById('root')!).render(<App />)
