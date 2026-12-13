// Affiche toutes les surfaces d'un MessageProcessor (modèle repris du README de @a2ui/react).
import {useEffect, useState} from 'react';
import type {MessageProcessor} from '@a2ui/web_core';
import {A2uiSurface, type ReactCatalogComponent} from '@a2ui/react';

export function Surfaces({processor}: {processor: MessageProcessor<ReactCatalogComponent>}) {
  const [surfaces, setSurfaces] = useState(() => Array.from(processor.getSurfaces().values()));
  useEffect(() => {
    const sync = () => setSurfaces(Array.from(processor.getSurfaces().values()));
    sync();
    const cree = processor.onSurfaceCreated(sync);
    const supprimee = processor.onSurfaceDeleted(sync);
    return () => {
      cree.unsubscribe();
      supprimee.unsubscribe();
    };
  }, [processor]);
  return (
    <>
      {surfaces.map(s => (
        <div key={s.id} data-surface={s.id} data-catalogue={s.defaultCatalog?.id}>
          <A2uiSurface surface={s} />
        </div>
      ))}
    </>
  );
}
