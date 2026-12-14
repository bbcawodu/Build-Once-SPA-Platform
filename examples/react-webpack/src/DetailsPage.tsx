import React from 'react';
import { useParams } from 'react-router-dom';

export default function DetailsPage(): React.ReactElement {
  const { id } = useParams();
  return (
    <section>
      <h2>Async Chunk Route</h2>
      <p>
        Loaded item <strong>{id}</strong> from a dynamically fetched Webpack
        chunk using the runtime <code>__webpack_public_path__</code>.
      </p>
    </section>
  );
}
