/**
 * La rueda que hace andar la historia: dos discos de cartulina cogidos con un ojete. El de dentro la pone en
 * marcha y gira con ella; el de fuera lleva escritas las velocidades y vale la que queda arriba, bajo la marca.
 */
import type { Ref } from 'react';
import { VELOCIDADES } from '#aplicacion/laboratorio/reproductor.ts';
import type { Velocidad } from '#aplicacion/laboratorio/reproductor.ts';

/** Como se imprimen en el disco y como se leen en voz alta. */
const ESCRITAS: Readonly<Record<Velocidad, readonly [string, string]>> = {
  0.5: ['½', 'a la mitad'],
  1: ['1', 'normal'],
  2: ['2', 'al doble'],
  4: ['4', 'por cuatro'],
  8: ['8', 'por ocho'],
};
const VUELTA = 360 / VELOCIDADES.length;

interface Props {
  readonly enMarcha: boolean;
  /** Ya no queda nada por ver: la rueda vuelve a empezar. */
  readonly alFinal: boolean;
  readonly velocidad: Velocidad;
  readonly apagada: boolean;
  /** Gira con la historia: quien la mueve escribe en ella el paso, `--posicion`. */
  readonly ref: Ref<HTMLDivElement>;
  readonly alGirar: () => void;
  readonly alCambiar: (velocidad: Velocidad) => void;
}

export function Rueda({ enMarcha, alFinal, velocidad, apagada, ref, alGirar, alCambiar }: Props) {
  const lugar = VELOCIDADES.indexOf(velocidad);
  const siguiente = VELOCIDADES[(lugar + 1) % VELOCIDADES.length] ?? velocidad;
  return (
    <div
      ref={ref}
      className="rueda"
      data-apagada={apagada ? '' : undefined}
      data-en-marcha={enMarcha ? '' : undefined}
    >
      <button
        type="button"
        className="rueda__disco"
        aria-label={`Velocidad ${ESCRITAS[velocidad][1]}. Ponerla ${ESCRITAS[siguiente][1]}`}
        disabled={apagada}
        onClick={() => {
          alCambiar(siguiente);
        }}
      />
      {/* Fuera del botón: son la escala impresa en el disco, no su nombre. */}
      <span className="rueda__cifras" style={{ rotate: `${-lugar * VUELTA}deg` }} aria-hidden="true">
        {VELOCIDADES.map((una, cual) => (
          <span
            key={una}
            data-puesta={una === velocidad ? '' : undefined}
            style={{ rotate: `${cual * VUELTA}deg` }}
          >
            {ESCRITAS[una][0]}
          </span>
        ))}
      </span>
      <button
        type="button"
        className="rueda__eje"
        aria-label={enMarcha ? 'Parar' : alFinal ? 'Verlo otra vez' : 'Poner en marcha'}
        disabled={apagada}
        onClick={alGirar}
      >
        <svg viewBox="-20 -20 40 40" aria-hidden="true">
          <g className="rueda__giro">
            <path d="M-11.5 4.2A12.2 12.2 0 1 1 4.2 11.5" />
            <path className="rueda__punta" d="M9.6 9.4L2.2 8l3 7z" />
          </g>
          <circle className="rueda__ojete" r="3.6" />
        </svg>
      </button>
    </div>
  );
}
