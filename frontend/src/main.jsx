import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from './App.jsx';
import { LanguageProvider } from './lib/i18n.jsx';
import { SiteProvider } from './lib/site.jsx';
import { AuthProvider } from './lib/auth.jsx';
import './index.css';

// Optional Google Analytics (set VITE_GA_ID in .env)
const GA = import.meta.env.VITE_GA_ID;
if (GA) {
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
  };
  window.gtag('js', new Date());
  window.gtag('config', GA);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <SiteProvider>
          <AuthProvider>
            <App />
            <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: 'Mukta, sans-serif', fontSize: '0.95rem' } }} />
          </AuthProvider>
        </SiteProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>
);
