/** El archivo entero, de punta a punta. Se toca donde sea y se pide el byte que hay ahí. */
import type { KeyboardEvent, PointerEvent } from 'react';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { byteEn, tramosDe } from './geometria.ts';
import type { Tramo } from './geometria.ts';

const NOMBRES: Readonly<Record<Tramo['con'], string>> = {
  directos: 'con los directos',
  indirecto: 'con el indirecto',
  doble: 'con el doble',
  triple: 'con el triple',
};
/** Lo que tiene que medir un tramo, de los mil de la barra, para escribir dentro. */
const CABE_EL_NOMBRE = 320;

interface Props {
  readonly tamano: number;
  readonly bytesPorBloque: 1024 | 2048 | 4096;
  readonly posicion: number | null;
  /** `null` si ahora no se puede pedir. */
  readonly pedir: ((posicion: number) => void) | null;
}

export function ElegirByte({ tamano, bytesPorBloque, posicion, pedir }: Props) {
  const donde = posicion === null || tamano === 0 ? 0 : (100 * Math.min(posicion, tamano)) / tamano;
  const dibujo = (
    <>
      <span className="inodo__archivo">
        {tramosDe({ tamano, bytesPorBloque }).map(({ con, desde, hasta }) => (
          <i
            key={con}
            data-con={con}
            style={{ insetInlineStart: `${desde / 10}%`, inlineSize: `${(hasta - desde) / 10}%` }}
          >
            {hasta - desde >= CABE_EL_NOMBRE && <span>{NOMBRES[con]}</span>}
          </i>
        ))}
        {posicion !== null && tamano > 0 && (
          <i className="inodo__aqui" style={{ insetInlineStart: `${donde}%` }} />
        )}
      </span>
      <span className="inodo__pide">
        {posicion === null
          ? 'El archivo está vacío'
          : `Byte ${numeroEscrito(posicion)} de ${numeroEscrito(tamano)}`}
      </span>
    </>
  );
  if (pedir === null || tamano === 0) return <span className="inodo__elegir">{dibujo}</span>;

  const alTeclear = (evento: KeyboardEvent<HTMLElement>): void => {
    const ahora = posicion ?? 0;
    const punteros = bytesPorBloque / 4;
    const destinos: Readonly<Record<string, number>> = {
      ArrowLeft: ahora - bytesPorBloque,
      ArrowDown: ahora - bytesPorBloque,
      ArrowRight: ahora + bytesPorBloque,
      ArrowUp: ahora + bytesPorBloque,
      PageDown: ahora - bytesPorBloque * punteros,
      PageUp: ahora + bytesPorBloque * punteros,
      Home: 0,
      End: tamano - 1,
    };
    const destino = destinos[evento.key];
    if (destino === undefined || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    evento.preventDefault();
    evento.stopPropagation();
    pedir(Math.max(0, Math.min(tamano - 1, destino)));
  };
  const alSenalar = ({ currentTarget: archivo, clientX }: PointerEvent<HTMLElement>): void => {
    const { left, width } = archivo.getBoundingClientRect();
    pedir(byteEn(tamano, (clientX - left) / width));
  };
  return (
    <button
      type="button"
      className="inodo__elegir"
      role="slider"
      aria-label="Qué byte del archivo se pide"
      aria-valuemin={0}
      aria-valuemax={tamano - 1}
      aria-valuenow={Math.min(posicion ?? 0, tamano - 1)}
      aria-valuetext={`Byte ${numeroEscrito(posicion ?? 0)}`}
      onKeyDown={alTeclear}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.stopPropagation();
        evento.currentTarget.focus({ preventScroll: true });
        evento.currentTarget.setPointerCapture(evento.pointerId);
        alSenalar(evento);
      }}
      onPointerMove={(evento) => {
        if (evento.currentTarget.hasPointerCapture(evento.pointerId)) alSenalar(evento);
      }}
      onClick={(evento) => {
        // Aquí no hay ninguna nota que abrir.
        evento.preventDefault();
      }}
    >
      {dibujo}
    </button>
  );
}
