/** Quién hace qué en cada momento: un carril por hilo, por núcleo o por tarea, y el tiempo hacia la derecha. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { letrasDe, siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte } from './comun.ts';
import { numerosDe } from './ejes.ts';

export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
  /** Se ve si cabe. Lo que haga falta saber siempre va también en la ficha del carril. */
  readonly texto?: string | undefined;
  readonly marca?: Marca | undefined;
}

export interface Carril {
  /** Sin él, el carril solo se mira: lo que cuenta ya se toca en otra parte del dibujo. */
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly tramos: readonly Tramo[];
}

/** Hasta cuántas letras hay una regla que las enseña si caben. Un texto más largo no se escribe nunca. */
const ESCALONES = [2, 4, 6, 8, 12];

const enElEje = (desde: number, hasta: number, total: number): Medidas => ({
  '--desde': desde / total,
  '--dura': (hasta - desde) / total,
});

export function Carriles({
  carriles,
  hasta,
  ahora,
  escribir = String,
  pieza,
}: {
  readonly carriles: readonly Carril[];
  /** Lo que mide el eje, el mismo en toda la historia. */
  readonly hasta: number;
  readonly ahora?: number;
  readonly escribir?: (numero: number) => string;
  readonly pieza: Reparte;
}) {
  const total = Math.max(hasta, Number.EPSILON);
  const medidas: Medidas = { '--filas': carriles.length };
  return (
    <div className="formas-carriles" style={medidas}>
      {carriles.map(({ id, nombre, tramos }, fila) => (
        <span
          key={id ?? nombre}
          className="formas-carril"
          style={{ gridRow: fila + 1 }}
          {...siSeToca(pieza, id)}
        >
          <span className="formas-carril__nombre">{nombre}</span>
          <span className="formas-carril__via">
            {tramos.map((tramo) => (
              <i
                key={tramo.desde}
                className="formas-caja"
                data-marca={tramo.marca}
                data-letras={ESCALONES.find((letras) => letras >= letrasDe(tramo.texto ?? ''))}
                style={enElEje(tramo.desde, tramo.hasta, total)}
              >
                {tramo.texto !== undefined && <b>{tramo.texto}</b>}
              </i>
            ))}
          </span>
        </span>
      ))}
      <span className="formas-carriles__eje" aria-hidden>
        {numerosDe({ desde: 0, hasta: total }, 5).map((numero) => (
          <i key={numero} style={enElEje(numero, numero, total)}>
            {escribir(numero)}
          </i>
        ))}
      </span>
      {ahora !== undefined && (
        <span className="formas-carriles__ahora" aria-hidden>
          <i style={enElEje(ahora, ahora, total)} />
        </span>
      )}
    </div>
  );
}
