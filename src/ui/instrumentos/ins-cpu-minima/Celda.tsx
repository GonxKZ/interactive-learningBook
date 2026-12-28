/** Una tarjeta de la memoria sacada del fichero: sus ocho cifras, que se pueden cambiar, y la orden que forman. */
import {
  codigoDe,
  desensamblar,
  direccionDe,
  ordenDe,
} from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';

const PESOS = [128, 64, 32, 16, 8, 4, 2, 1] as const;

interface Props {
  readonly celda: number;
  readonly numero: number;
  /** `null` si ahora no se puede cambiar. */
  readonly escribir: ((valor: number) => void) | null;
}

export function Celda({ celda, numero, escribir }: Props) {
  const orden = ordenDe(numero);
  return (
    <div className="cpu__celda">
      <div className="cpu__cifras" role="group" aria-label={`Las ocho cifras de la celda ${celda}`}>
        {PESOS.map((peso) => {
          const puesta = (numero & peso) !== 0;
          return (
            <button
              key={peso}
              type="button"
              aria-pressed={puesta}
              aria-label={`La cifra que vale ${peso}`}
              disabled={escribir === null}
              onClick={() => {
                escribir?.(numero ^ peso);
              }}
            >
              <b>{puesta ? 1 : 0}</b>
              <span>{peso}</span>
            </button>
          );
        })}
      </div>
      <div className="cpu__mitades">
        <span>
          código <b>{codigoDe(numero)}</b>
        </span>
        <span>
          dirección <b>{direccionDe(numero)}</b>
        </span>
      </div>
      <p>
        {orden === null ? (
          <>
            Ninguna orden tiene el código <b>{codigoDe(numero)}</b>.
          </>
        ) : (
          <>
            Leído como orden, <b>{numero}</b> es <b>{desensamblar(numero)}</b>.
          </>
        )}
      </p>
    </div>
  );
}
