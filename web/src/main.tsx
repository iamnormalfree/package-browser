import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Get the root element
const rootElement = document.getElementById('root')!

// Add class to indicate app is loaded (hides loading spinner)
const handleAppLoad = () => {
  document.body.classList.add('app-loaded')
}

// Create root and render app
const root = ReactDOM.createRoot(rootElement)
root.render(
  <React.StrictMode>
    <App onLoad={handleAppLoad} />
  </React.StrictMode>,
)

// Ensure loading state is hidden after React takes over
setTimeout(handleAppLoad, 100)
