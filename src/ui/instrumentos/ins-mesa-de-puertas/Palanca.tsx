/**
 * Una entrada del circuito: una palanca de cartulina en su ranura. Un toque la cambia de 0 a 1, y si se arrastra se
 * queda en la tensión que se quiera. Con el teclado, las flechas.
 */
import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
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
  const campo = useRef<HTMLInputElement>(null);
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
    const llega = suyo.mv - ((clientY - suyo.y) / RECORRIDO) * TENSIONES.vdd;
    return Math.min(TENSIONES.vdd, Math.max(0, Math.round(llega / SALTO) * SALTO));
  };
  return (
    <div
      className="puertas__palanca"
      style={medidas}
      data-suelta={suelta ? '' : undefined}
      data-apagada={poner === null ? '' : undefined}
      onPointerDown={(evento) => {
        if (poner === null || evento.button !== 0) return;
        // El libro pasa la página con el mismo gesto: este ya tiene dueño.
        evento.preventDefault();
        evento.currentTarget.setPointerCapture(evento.pointerId);
        gesto.current = { y: evento.clientY, mv, movido: false };
        campo.current?.focus({ preventScroll: true });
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
        // Un lector de pantalla pulsa sin dedo.
        if (evento.detail === 0) cambiar();
        evento.preventDefault();
      }}
    >
      <span className="puertas__nombre" data-largo={nombre.length > 2 ? '' : undefined} aria-hidden="true">
        {nombre}
      </span>
      <span className="puertas__ranura" aria-hidden="true">
        <span className="puertas__pomo" data-lleno={visto > 0 ? '' : undefined}>
          {visto === 0 ? '0' : visto === TENSIONES.vdd ? '1' : String(visto / 1000).replace('.', ',')}
        </span>
      </span>
      {!enPapel && (
        <input
          ref={campo}
          type="range"
          aria-label={`Entrada ${nombre}`}
          aria-orientation="vertical"
          aria-valuetext={decirLectura({ mv: visto, estado: 'alimentado' })}
          min={0}
          max={TENSIONES.vdd}
          step={SALTO}
          value={visto}
          disabled={poner === null}
          onChange={({ currentTarget }) => {
            poner?.(Number(currentTarget.value));
          }}
          onKeyDown={(evento: KeyboardEvent) => {
            if (evento.key !== ' ' && evento.key !== 'Enter') return;
            evento.preventDefault();
            cambiar();
          }}
        />
      )}
    </div>
  );
}
