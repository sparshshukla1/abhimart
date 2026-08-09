import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setAuthTokenGetter, setBaseUrl } from '@abhimart/api-client/custom-fetch';

setBaseUrl(import.meta.env.VITE_API_URL || import.meta.env.BASE_URL);
setAuthTokenGetter(() => {
  return localStorage.getItem('abhimart_token');
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
