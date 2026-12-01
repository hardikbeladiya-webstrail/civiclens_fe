import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import '@flaticon/flaticon-uicons/css/regular/rounded.css';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Toaster position="top-center" toastOptions={{ duration: 5000 }} />
  </StrictMode>,
);
