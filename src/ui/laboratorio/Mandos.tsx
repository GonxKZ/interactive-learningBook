/** Los controles de la historia: la línea de tiempo, que se arrastra, y los botones que la mueven. */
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
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const { marca, marcas, sentido, velocidad, anteriores, aMedida, calculando } = reproduccion;
  const total = duracion(reproduccion);
  const alFinal = marca >= marcas.length - 1 && !calculando;
  const rayas = cerrada ? [] : rayasDe(reproduccion);
  return (
    <div className="banco-mandos" role="group" aria-label="Controles de la historia">
      <div className="banco-tiempo" data-vacia={total === 0 ? '' : undefined}>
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
          disabled={cerrada || total === 0}
          aria-label="Línea de tiempo"
          aria-valuetext={`${rotulo}. ${narracion}`}
          onChange={(evento) => {
            ordenar({ tipo: 'ir', marca: evento.target.valueAsNumber });
          }}
        />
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
