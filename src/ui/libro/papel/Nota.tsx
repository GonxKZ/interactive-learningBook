/**
 * Un papel pegado encima de la página con un trozo de cinta. Si lo que cuenta no cabe, sigue a la vuelta: lo dice
 * la esquina doblada, como en el resto del libro. Mide siempre lo que su cara más larga.
 */
import { useState } from 'react';
import type { ReactNode, Ref } from 'react';

interface Props {
  /** De qué es la nota, para quien la oye en vez de verla. */
  readonly nombre: string;
  readonly caras: readonly ReactNode[];
  /** La cara por la que se abre. */
  readonly primera?: number;
  readonly alQuitar: () => void;
  readonly ref?: Ref<HTMLDivElement>;
}

export function Nota({ nombre, caras, primera = 0, alQuitar, ref }: Props) {
  const [vuelta, girar] = useState(primera);
  const visible = vuelta % caras.length;
  return (
    <div className="nota" role="dialog" aria-label={nombre} tabIndex={-1} ref={ref}>
      <button type="button" className="nota__cinta" aria-label="Quitar la nota" onClick={alQuitar} />
      {caras.map((cara, lugar) => (
        <div
          key={lugar}
          className="nota__cara"
          data-visible={lugar === visible ? '' : undefined}
          inert={lugar !== visible}
        >
          {cara}
        </div>
      ))}
      {caras.length > 1 && (
        <button
          type="button"
          className="nota__esquina"
          aria-label={visible === caras.length - 1 ? 'Volver a la primera cara' : 'Sigue a la vuelta'}
          onClick={() => {
            girar(visible + 1);
          }}
        />
      )}
    </div>
  );
}
