import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { installUiSounds } from './sound.js'
import { installSquircles } from './squircle.js'

installUiSounds()
// Before the first render, so pages never flash plain rounded corners.
installSquircles()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
