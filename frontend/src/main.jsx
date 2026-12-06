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
        position="top-right"
        gutter={10}
        toastOptions={{
          duration: 4000,
          className: 'himar-toast',
          style: {
            background: '#FFFDFA',
            color: '#241812',
            borderRadius: '16px',
            border: '1px solid #E8DDCE',
            boxShadow: '0 18px 44px -20px rgba(36, 24, 18, 0.3)',
            fontSize: '13px',
            fontWeight: 500,
            padding: '12px 16px',
          },
          success: {
            iconTheme: { primary: '#5F7F63', secondary: '#FFFDFA' },
          },
          error: {
            iconTheme: { primary: '#C0562F', secondary: '#FFFDFA' },
          },
        }}
      />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
