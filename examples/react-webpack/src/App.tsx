import React, { Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { StaticImg, useRuntimeBasePath } from '@build-once-spa/react';

const LazyDetailsPage = React.lazy(() => import('./DetailsPage'));

export function App(): React.ReactElement {
  const { basePath, publicPath, routerBasename, redirectUrl } =
    useRuntimeBasePath();

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Build-Once React + Webpack 5 SPA</h1>
      <p>
        This exact compiled bundle runs unchanged at root (<code>/</code>) or
        any preview/release subpath (<code>/previews/pr-142</code>).
      </p>

      <pre>{JSON.stringify({ basePath, publicPath, routerBasename }, null, 2)}</pre>

      <nav style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        <Link to="/">Home</Link>
        <Link to="/items/99">Deep Link (Lazy Chunk)</Link>
        <a href={redirectUrl('/session-expired?reason=demo')}>
          Full-Page Redirect Example
        </a>
      </nav>

      <StaticImg src="/images/brand-mark.svg" alt="Static brand mark" width={32} />

      <Suspense fallback={<p>Loading async chunk...</p>}>
        <Routes>
          <Route path="/" element={<p>Home route mounted cleanly.</p>} />
          <Route path="/items/:id" element={<LazyDetailsPage />} />
        </Routes>
      </Suspense>
    </main>
  );
}
