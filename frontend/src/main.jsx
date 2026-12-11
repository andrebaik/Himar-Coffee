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
        containerClassName="craft-ui-layer"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#FFFBF2',
            color: '#000000',
            borderRadius: '0px',
            border: '1px solid #000000',
          },
          success: {
            iconTheme: { primary: '#000000', secondary: '#FFFBF2' },
          },
          error: {
            iconTheme: { primary: '#D22226', secondary: '#FFFFFF' },
          },
        }}
      />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
