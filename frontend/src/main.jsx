import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3200,
          style: {
            background: '#3f2c21',
            color: '#f8f0e6',
            borderRadius: '999px',
            border: '1px solid rgba(239, 217, 189, 0.2)',
            fontFamily: 'Archivo, system-ui, sans-serif',
            fontSize: '0.9rem',
          },
          success: {
            iconTheme: { primary: '#bfd7dc', secondary: '#21160f' },
          },
          error: {
            iconTheme: { primary: '#efd9bd', secondary: '#21160f' },
          },
        }}
      />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
