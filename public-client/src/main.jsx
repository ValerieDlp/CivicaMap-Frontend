import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { InteractionProvider } from './context/InteractionContext.jsx';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <InteractionProvider>
          <App />
        </InteractionProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
