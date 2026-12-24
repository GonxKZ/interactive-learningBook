/**
 * La regla de los sitios. Toda ella es un solo mando: se arrastra de un sitio a otro y se pregunta por lo que hay en
 * medio. Un toque marca solo el primero, y el siguiente, el último. Con el teclado, las flechas y luego Intro.
 */
import { useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { CUANTOS } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import type { Tramo } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { tramoDe } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { ordinal } from '#dominio/instrumentos/ins-intervalos/texto.ts';

const SITIOS = Array.from({ length: CUANTOS }, (_, cual) => cual + 1);

/** Los dos sitios entre los que está el dedo mientras se arrastra. */
interface Arrastre {
  readonly del: number;
  readonly al: number;
}

/** Lo que coge la pinza: donde está el dedo, lo que hay marcado o lo último que se ha preguntado. */
function cogido({ ultimo, marcado }: Estado, arrastre: Arrastre | null): Tramo | null {
  if (arrastre !== null) return tramoDe(arrastre);
  if (marcado !== null) return tramoDe({ del: marcado, al: marcado });
  return ultimo?.tarea.tipo === 'preguntar' ? tramoDe(ultimo.tarea) : null;
}

interface Props {
  readonly estado: Estado;
  /** `null` si ahora no se puede preguntar. */
  readonly actuar: ((accion: Accion) => void) | null;
}

export function Regla({ estado, actuar }: Props) {
  const [arrastre, arrastrar] = useState<Arrastre | null>(null);
  const [cursor, llevar] = useState(1);
  const tramo = cogido(estado, arrastre);
  const cambia = tramo === null && estado.ultimo?.tarea.tipo === 'cambiar' ? estado.ultimo.tarea.sitio : null;
  const dibujo = (
    <>
      {tramo !== null && <i style={{ gridColumn: `${tramo.de + 1} / ${tramo.hasta + 1}` }} />}
      {SITIOS.map((sitio) => {
        const dentro = tramo !== null && tramo.de < sitio && sitio <= tramo.hasta;
        return (
          <span key={sitio} data-marca={dentro ? 'dentro' : sitio === cambia ? 'cambia' : undefined}>
            {sitio}
          </span>
        );
      })}
    </>
  );
  if (actuar === null) return <div className="tramos__regla">{dibujo}</div>;

  const debajoDe = ({ currentTarget: regla, clientX }: PointerEvent<HTMLElement>): number => {
    const { left, width } = regla.getBoundingClientRect();
    return Math.min(CUANTOS, Math.max(1, Math.ceil(((clientX - left) / width) * CUANTOS)));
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
    if (destino === undefined || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    evento.preventDefault();
    evento.stopPropagation();
    llevar(Math.min(CUANTOS, Math.max(1, destino)));
  };
  return (
    <button
      type="button"
      className="tramos__regla"
      role="slider"
      aria-label={
        estado.marcado === null
          ? 'Dónde empieza la pregunta. Intro lo marca'
          : 'Dónde acaba la pregunta. Intro la hace'
      }
      aria-valuemin={1}
      aria-valuemax={CUANTOS}
      aria-valuenow={cursor}
      aria-valuetext={`El ${ordinal(cursor)}`}
      onKeyDown={alTeclear}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.stopPropagation();
        evento.currentTarget.focus({ preventScroll: true });
        evento.currentTarget.setPointerCapture(evento.pointerId);
        const sitio = debajoDe(evento);
        arrastrar({ del: estado.marcado ?? sitio, al: sitio });
      }}
      onPointerMove={(evento) => {
        if (arrastre !== null) arrastrar({ ...arrastre, al: debajoDe(evento) });
      }}
      onPointerCancel={() => {
        arrastrar(null);
      }}
      onPointerUp={() => {
        if (arrastre === null) return;
        const { del, al } = arrastre;
        arrastrar(null);
        llevar(al);
        actuar(
          del === al && estado.marcado === null
            ? { tipo: 'marcar', sitio: al }
            : { tipo: 'preguntar', del: Math.min(del, al), al: Math.max(del, al) },
        );
      }}
      onClick={(evento) => {
        // Aquí no hay ninguna nota que abrir. El dedo y el ratón ya han hecho lo suyo al soltar.
        evento.preventDefault();
        if (evento.detail === 0) actuar({ tipo: 'marcar', sitio: cursor });
      }}
    >
      {dibujo}
    </button>
  );
}
