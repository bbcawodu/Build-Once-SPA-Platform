import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import {
  RuntimeBasePathProvider,
  getReactRouterBasename,
} from '@build-once-spa/react';
import { App } from './App';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root not found in document.');
}

createRoot(container).render(
  <React.StrictMode>
    <RuntimeBasePathProvider>
      <BrowserRouter basename={getReactRouterBasename()}>
        <App />
      </BrowserRouter>
    </RuntimeBasePathProvider>
  </React.StrictMode>,
);
