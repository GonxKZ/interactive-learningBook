/**
 * Los controles de la historia: la línea de tiempo, que se arrastra, y los botones que la mueven.
 *
 * La línea es un `input` de los de siempre, que se maneja con el teclado y el lector de pantalla y va de paso
 * en paso. El dedo tiene más precisión: arrastra por medio de los pasos, y el dibujo se queda donde esté.
 */
import type { PointerEvent, RefObject } from 'react';
import { duracion, VELOCIDADES } from '#aplicacion/laboratorio/reproductor.ts';
import type { Orden, Reproduccion } from '#aplicacion/laboratorio/reproductor.ts';

interface Props<Configuracion, Estado, Accion, Suceso> {
  readonly reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>;
  readonly cerrada: boolean;
  /** Cómo se lee la marca: «Paso 3 de 12 · ciclo 40». */
  readonly rotulo: string;
  /** Lo que ha pasado en ese paso, para quien no ve el dibujo. */
  readonly narracion: string;
  readonly ordenar: (orden: Orden<Configuracion, Accion>) => void;
  /** Donde la película escribe por dónde va, para que el mando la siga (`--avance`, de 0 a 1). */
  readonly contenedor: RefObject<HTMLDivElement | null>;
  /** El dedo está en este punto, con decimales. */
  readonly alArrastrar: (posicion: number) => void;
  readonly alSoltar: () => void;
}

/** Con más, las rayas se juntan y ya no señalan nada. */
const MAXIMO_DE_RAYAS = 160;

/** Los puntos de la línea en los que el lector decidió algo, y una raya por paso si caben. */
function rayasDe<Configuracion, Estado, Accion, Suceso>({
  pistas,
  marcas,
}: Reproduccion<Configuracion, Estado, Accion, Suceso>): readonly {
  readonly marca: number;
  readonly propia: boolean;
}[] {
  return marcas.flatMap((lugares, marca) => {
    const antes = marcas[marca - 1];
    if (antes === undefined) return [];
    const propia = lugares.some(
      (paso, cual) => paso !== antes[cual] && pistas[cual]?.pasos[paso - 1]?.propio === true,
    );
    return propia || marcas.length <= MAXIMO_DE_RAYAS ? [{ marca, propia }] : [];
  });
}

const esVelocidad = (valor: number): valor is (typeof VELOCIDADES)[number] =>
  VELOCIDADES.some((velocidad) => velocidad === valor);

export function Mandos<Configuracion, Estado, Accion, Suceso>({
  reproduccion,
  cerrada,
  rotulo,
  narracion,
  ordenar,
  contenedor,
  alArrastrar,
  alSoltar,
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const { marca, marcas, sentido, velocidad, anteriores, aMedida, calculando } = reproduccion;
  const total = duracion(reproduccion);
  const alFinal = marca >= marcas.length - 1 && !calculando;
  const rayas = cerrada ? [] : rayasDe(reproduccion);
  const apagada = cerrada || total === 0;
  const dedoEn = ({ clientX, currentTarget }: PointerEvent<HTMLElement>): number => {
    const { x, width } = currentTarget.getBoundingClientRect();
    return total * Math.min(1, Math.max(0, (clientX - x) / width));
  };
  return (
    <div className="banco-mandos" role="group" aria-label="Controles de la historia" ref={contenedor}>
      <div
        className="banco-tiempo"
        data-apagada={apagada ? '' : undefined}
        onPointerDown={(evento) => {
          if (apagada || evento.button !== 0) return;
          evento.preventDefault();
          evento.currentTarget.setPointerCapture(evento.pointerId);
          evento.currentTarget.querySelector('input')?.focus({ preventScroll: true });
          alArrastrar(dedoEn(evento));
        }}
        onPointerMove={(evento) => {
          if (evento.currentTarget.hasPointerCapture(evento.pointerId)) alArrastrar(dedoEn(evento));
        }}
        onLostPointerCapture={alSoltar}
      >
        <span className="banco-tiempo__rayas" aria-hidden="true">
          {rayas.map(({ marca: lugar, propia }) => (
            <span
              key={lugar}
              data-propia={propia ? '' : undefined}
              data-pasada={lugar <= marca ? '' : undefined}
              style={{ insetInlineStart: `${(100 * lugar) / total}%` }}
            />
          ))}
        </span>
        <input
          type="range"
          min={0}
          max={total}
          step={1}
          value={marca}
          disabled={apagada}
          aria-label="Línea de tiempo"
          aria-valuetext={`${rotulo}. ${narracion}`}
          onChange={(evento) => {
            ordenar({ tipo: 'ir', marca: evento.target.valueAsNumber });
          }}
        />
        <span className="banco-tiempo__mando" aria-hidden="true" />
      </div>
      <div className="banco-mandos__botones">
        <button
          type="button"
          className="banco-boton"
          disabled={cerrada || marca === 0}
          onClick={() => {
            ordenar({ tipo: 'atras' });
          }}
        >
          Atrás
        </button>
        <button
          type="button"
          className="banco-boton banco-boton--principal"
          disabled={cerrada || total === 0}
          onClick={() => {
            ordenar(sentido === 0 ? { tipo: 'reproducir', sentido: 1 } : { tipo: 'pausar' });
          }}
        >
          {/* Los dos rótulos ocupan el mismo sitio: el botón no cambia de ancho al pulsarlo. */}
          <span className="banco-boton__turno" data-oculto={sentido === 0 ? undefined : ''}>
            {alFinal && total > 0 ? 'Repetir' : 'Reproducir'}
          </span>
          <span className="banco-boton__turno" data-oculto={sentido === 0 ? '' : undefined}>
            Parar
          </span>
        </button>
        <button
          type="button"
          className="banco-boton"
          disabled={cerrada || alFinal}
          onClick={() => {
            ordenar({ tipo: 'adelante' });
          }}
        >
          Adelante
        </button>
        <span className="banco-mandos__aparte">
          <button
            type="button"
            className="banco-boton banco-boton--discreto"
            disabled={cerrada || marca === 0}
            onClick={() => {
              ordenar({ tipo: 'reproducir', sentido: -1 });
            }}
          >
            Rebobinar
          </button>
          <label className="banco-mandos__velocidad">
            <span>Velocidad</span>
            <select
              value={velocidad}
              onChange={(evento) => {
                const elegida = Number(evento.target.value);
                if (esVelocidad(elegida)) ordenar({ tipo: 'velocidad', velocidad: elegida });
              }}
            >
              {VELOCIDADES.map((una) => (
                <option key={una} value={una}>
                  {String(una).replace('.', ',')}×
                </option>
              ))}
            </select>
          </label>
          {(anteriores.length > 0 || aMedida) && (
            <>
              <button
                type="button"
                className="banco-boton banco-boton--discreto"
                disabled={anteriores.length === 0}
                onClick={() => {
                  ordenar({ tipo: 'deshacer' });
                }}
              >
                Deshacer
              </button>
              <button
                type="button"
                className="banco-boton banco-boton--discreto"
                onClick={() => {
                  ordenar({ tipo: 'reiniciar' });
                }}
              >
                Como al principio
              </button>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
