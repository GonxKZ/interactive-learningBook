/**
 * La regla de los sitios. Toda ella es un solo mando: se arrastra un tirador de la pinza, o de un sitio a otro, y se pregunta
 * por lo que hay en medio. Un toque marca solo el primero, y el siguiente, el último. Con el teclado, las flechas y Intro.
 */
import { useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import type { Tramo } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { CUANTOS } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { tramoDe } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { ordinal } from '#dominio/instrumentos/ins-intervalos/texto.ts';
import type { Pinza } from './pinza.ts';
import { anclaDe, sitioEn } from './pinza.ts';

const SITIOS = Array.from({ length: CUANTOS }, (_, cual) => cual + 1);
const MARCAS = { espera: 'espera', elige: 'dentro', preguntado: 'dentro', cambia: 'cambia' } as const;

interface Arrastre {
  /** La punta que no se mueve. */
  readonly ancla: number;
  readonly al: number;
  /** Si el dedo no ha salido del sitio en el que bajó. */
  readonly toque: boolean;
}

interface Props {
  readonly estado: Estado;
  readonly pinza: Pinza;
  /** Dónde está la pinza mientras se mueve, y `null` al soltarla. */
  readonly elegir: (tramo: Tramo | null) => void;
  /** `null` si ahora no se puede preguntar. */
  readonly actuar: ((accion: Accion) => void) | null;
}

export function Regla({ estado: { marcado }, pinza, elegir, actuar }: Props) {
  const [arrastre, arrastrar] = useState<Arrastre | null>(null);
  const [cursor, llevar] = useState(1);
  const [conTeclas, usarTeclas] = useState(false);
  const dibujo = (
    <>
      <i style={{ gridColumn: `${pinza.de + 1} / ${pinza.hasta + 1}` }} data-como={pinza.como} />
      {SITIOS.map((sitio) => (
        <span
          key={sitio}
          data-marca={pinza.de < sitio && sitio <= pinza.hasta ? MARCAS[pinza.como] : undefined}
          data-cursor={conTeclas && sitio === cursor ? '' : undefined}
        >
          {sitio}
        </span>
      ))}
    </>
  );
  if (actuar === null) return <div className="tramos__regla">{dibujo}</div>;

  const columnaDe = ({ currentTarget: regla, clientX }: PointerEvent<HTMLElement>) => {
    const { left, width } = regla.getBoundingClientRect();
    return { columna: ((clientX - left) / width) * CUANTOS, lado: width / CUANTOS };
  };
  const mover = (nuevo: Arrastre): void => {
    arrastrar(nuevo);
    // Un toque acaba lo que estaba marcado. En cuanto el dedo se mueve, cuenta el sitio en el que bajó.
    elegir(tramoDe({ del: nuevo.toque && marcado !== null ? marcado : nuevo.ancla, al: nuevo.al }));
  };
  const dejar = (): void => {
    arrastrar(null);
    elegir(null);
  };
  const alTeclear = (evento: KeyboardEvent<HTMLElement>): void => {
    const destinos: Readonly<Record<string, number>> = {
      ArrowLeft: cursor - 1,
      ArrowDown: cursor - 1,
      ArrowRight: cursor + 1,
      ArrowUp: cursor + 1,
      Home: 1,
      End: CUANTOS,
    };
    const destino = destinos[evento.key];
    usarTeclas(true);
    if (destino === undefined || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    evento.preventDefault();
    evento.stopPropagation();
    const sitio = Math.min(CUANTOS, Math.max(1, destino));
    llevar(sitio);
    if (marcado !== null) elegir(tramoDe({ del: marcado, al: sitio }));
  };
  return (
    <button
      type="button"
      className="tramos__regla"
      role="slider"
      aria-label={
        marcado === null
          ? 'Dónde empieza la pregunta. Intro lo marca'
          : 'Dónde acaba la pregunta. Intro la hace'
      }
      aria-valuemin={1}
      aria-valuemax={CUANTOS}
      aria-valuenow={cursor}
      aria-valuetext={`El ${ordinal(cursor)}`}
      onFocus={({ currentTarget }) => {
        usarTeclas(currentTarget.matches(':focus-visible'));
      }}
      onBlur={() => {
        usarTeclas(false);
        elegir(null);
      }}
      onKeyDown={alTeclear}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.stopPropagation();
        evento.currentTarget.focus({ preventScroll: true });
        evento.currentTarget.setPointerCapture(evento.pointerId);
        usarTeclas(false);
        const { columna, lado } = columnaDe(evento);
        mover({ ancla: anclaDe(pinza, columna, lado), al: sitioEn(columna), toque: true });
      }}
      onPointerMove={(evento) => {
        const al = sitioEn(columnaDe(evento).columna);
        if (arrastre !== null && al !== arrastre.al) mover({ ...arrastre, al, toque: false });
      }}
      onPointerCancel={dejar}
      onPointerUp={() => {
        if (arrastre === null) return;
        const { ancla, al, toque } = arrastre;
        dejar();
        llevar(al);
        actuar(
          toque
            ? { tipo: 'marcar', sitio: al }
            : { tipo: 'preguntar', del: Math.min(ancla, al), al: Math.max(ancla, al) },
        );
      }}
      onClick={(evento) => {
        // Aquí no hay ninguna nota que abrir. El dedo y el ratón ya han hecho lo suyo al soltar.
        evento.preventDefault();
        if (evento.detail !== 0) return;
        elegir(null);
        actuar({ tipo: 'marcar', sitio: cursor });
      }}
    >
      {dibujo}
    </button>
  );
}
