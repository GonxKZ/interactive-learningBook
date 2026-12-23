/**
 * Una entrada del circuito: una palanca de cartulina en su ranura. Un toque la cambia de 0 a 1, y si se arrastra se
 * queda en la tensión que se quiera. Con el teclado, las flechas.
 */
import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import { decirLectura } from '#dominio/instrumentos/ins-mesa-de-puertas/textos.ts';
import type { Medidas } from './medidas.ts';
import { PISTA } from './geometria.ts';
import type { Puerto } from './geometria.ts';

/** Lo que se puede mover el dedo sin que deje de ser un toque. */
const TEMBLOR = 6;
/** Lo que hay que mover el dedo para ir de 0 V a 3,3 V. La ranura es más corta, y con ella no se atinaría. */
const RECORRIDO = 96;
const SALTO = 100;
/** Lo que sube o baja cada tecla. */
const TECLAS: Readonly<Partial<Record<string, number>>> = {
  ArrowUp: SALTO,
  ArrowRight: SALTO,
  ArrowDown: -SALTO,
  ArrowLeft: -SALTO,
  PageUp: 10 * SALTO,
  PageDown: -10 * SALTO,
  Home: -TENSIONES.vdd,
  End: TENSIONES.vdd,
};

const entreTopes = (mv: number): number =>
  Math.min(TENSIONES.vdd, Math.max(0, Math.round(mv / SALTO) * SALTO));

/** Lo que se le perdona a una palanca en la revisión visual, y por qué. */
const VAN_SEGUIDAS =
  'permite-blanco-pequeno: es una pieza del dibujo y pasa de los 24 píxeles que se le piden. Con 44, dos seguidas se quitarían el toque';

interface Props {
  readonly puerto: Puerto;
  readonly mv: number;
  /** Fuera del tablero: en fila, al pie de una caja abierta. */
  readonly suelta?: boolean;
  /** Impresa no hay nada que mover: queda el dibujo. */
  readonly enPapel?: boolean;
  /** `null` si ahora no se puede tocar. */
  readonly poner: ((mv: number) => void) | null;
}

export function Palanca({ puerto, mv, suelta = false, enPapel = false, poner }: Props) {
  const gesto = useRef<{ readonly y: number; readonly mv: number; movido: boolean } | null>(null);
  const [enLaMano, coger] = useState<number | null>(null);
  const { nombre, lado, en } = puerto;
  const visto = enLaMano ?? mv;
  const [dx, dy] = { izquierda: [-21, 0], derecha: [21, 0], arriba: [0, -28], abajo: [0, 28] }[lado];
  const medidas: Medidas = {
    '--x': en[0] * PISTA + (dx ?? 0),
    '--y': en[1] * PISTA + (dy ?? 0),
    '--sube': visto / TENSIONES.vdd,
    '--largo': nombre.length,
  };
  const cambiar = (): void => {
    poner?.(mv >= TENSIONES.vdd / 2 ? 0 : TENSIONES.vdd);
  };
  const seguir = ({ clientY }: PointerEvent): number | null => {
    const suyo = gesto.current;
    if (suyo === null) return null;
    if (Math.abs(clientY - suyo.y) >= TEMBLOR) suyo.movido = true;
    if (!suyo.movido) return null;
    return entreTopes(suyo.mv - ((clientY - suyo.y) / RECORRIDO) * TENSIONES.vdd);
  };
  const dibujo = (
    <>
      <span className="puertas__nombre" data-largo={nombre.length > 2 ? '' : undefined} aria-hidden="true">
        {nombre}
      </span>
      <span className="puertas__ranura" aria-hidden="true">
        <span className="puertas__pomo" data-lleno={visto > 0 ? '' : undefined}>
          {visto === 0 ? '0' : visto === TENSIONES.vdd ? '1' : String(visto / 1000).replace('.', ',')}
        </span>
      </span>
    </>
  );
  const comun = {
    className: 'puertas__palanca',
    style: medidas,
    'data-suelta': suelta ? '' : undefined,
    'data-lado': suelta ? undefined : lado,
  };
  if (enPapel) return <div {...comun}>{dibujo}</div>;
  return (
    <button
      {...comun}
      type="button"
      data-auditoria={suelta ? undefined : VAN_SEGUIDAS}
      role="slider"
      aria-label={`Entrada ${nombre}`}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={TENSIONES.vdd}
      aria-valuenow={visto}
      aria-valuetext={decirLectura({ mv: visto, estado: 'alimentado' })}
      disabled={poner === null}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.currentTarget.setPointerCapture(evento.pointerId);
        evento.currentTarget.focus({ preventScroll: true });
        gesto.current = { y: evento.clientY, mv, movido: false };
      }}
      onPointerMove={(evento) => {
        const llega = seguir(evento);
        if (llega !== null) coger(llega);
      }}
      onPointerUp={(evento) => {
        const llega = seguir(evento);
        const suyo = gesto.current;
        gesto.current = null;
        coger(null);
        if (suyo === null) return;
        if (llega === null) cambiar();
        else if (llega !== mv) poner?.(llega);
      }}
      onPointerCancel={() => {
        gesto.current = null;
        coger(null);
      }}
      onClick={(evento) => {
        // Con el espacio, con Intro y con un lector de pantalla se pulsa sin dedo.
        if (evento.detail === 0) cambiar();
        evento.preventDefault();
      }}
      onKeyDown={(evento) => {
        const salto = TECLAS[evento.key];
        if (salto === undefined) return;
        // Las flechas también pasan de un paso a otro en el banco.
        evento.preventDefault();
        evento.stopPropagation();
        poner?.(entreTopes(mv + salto));
      }}
    >
      {dibujo}
    </button>
  );
}
