import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router'
import { AuthProvider } from './context/AuthContext.jsx'
import { KitchenProvider } from './context/KitchenContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

//Format the files with Prettier thanks
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <KitchenProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </KitchenProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
