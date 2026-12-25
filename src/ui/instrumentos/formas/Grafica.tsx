/** Curvas con sus dos ejes, cada una con su trazo y su nombre, y el punto que se está mirando. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Medidas, Reparte } from './comun.ts';
import { lugarEn, numerosDe } from './ejes.ts';
import type { Eje } from './ejes.ts';

export interface Serie {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly puntos: readonly (readonly [x: number, y: number])[];
}

export interface EjeEscrito extends Eje {
  /** Qué mide, con su unidad: «Núcleos», «Tiempo, en ns». */
  readonly nombre: string;
  readonly escribir: (numero: number) => string;
  /** De qué número son las potencias que se escriben, si multiplica. */
  readonly base?: number;
}

export interface PuntoMirado {
  readonly id?: IdPieza;
  readonly x: number;
  readonly y: number;
  /** Lo que se lee a su lado: «8 núcleos: 4,7». Hasta unas 25 letras, que es lo que cabe en un teléfono. */
  readonly texto: string;
}

export function Grafica({
  series,
  ejeX,
  ejeY,
  punto,
  letrasDeY,
  pieza,
}: {
  readonly series: readonly Serie[];
  readonly ejeX: EjeEscrito;
  readonly ejeY: EjeEscrito;
  readonly punto?: PuntoMirado;
  /** Las letras del número más largo del eje de la izquierda. */
  readonly letrasDeY: number;
  readonly pieza: Reparte;
}) {
  const medidas: Medidas = { '--de-y': letrasDeY };
  const camino = (puntos: Serie['puntos']): string =>
    puntos
      .map(
        ([x, y], i) =>
          `${i === 0 ? 'M' : 'L'}${(lugarEn(ejeX, x) * 100).toFixed(2)} ${((1 - lugarEn(ejeY, y)) * 100).toFixed(2)}`,
      )
      .join(' ');
  const enX = (x: number): Medidas => ({ '--x': lugarEn(ejeX, x) });
  const enY = (y: number): Medidas => ({ '--y': 1 - lugarEn(ejeY, y) });
  return (
    <div className="formas-grafica" style={medidas}>
      <p className="formas-grafica__leyenda">
        {series.map(({ id, nombre }, trazo) => (
          <span key={nombre} data-trazo={trazo} {...siSeToca(pieza, id)}>
            <i aria-hidden />
            {nombre}
          </span>
        ))}
      </p>
      <span className="formas-grafica__nombre-y">{ejeY.nombre}</span>
      <div className="formas-grafica__caja">
        {numerosDe(ejeY, 4, ejeY.base).map((y) => (
          <i key={y} className="formas-grafica__y" style={enY(y)}>
            <b>{ejeY.escribir(y)}</b>
          </i>
        ))}
        {numerosDe(ejeX, 5, ejeX.base).map((x) => (
          <i key={x} className="formas-grafica__x" style={enX(x)}>
            <b>{ejeX.escribir(x)}</b>
          </i>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {series.map(({ nombre, puntos }, trazo) => (
            <path key={nombre} data-trazo={trazo} d={camino(puntos)} />
          ))}
        </svg>
        {punto !== undefined && (
          <span
            className="formas-grafica__punto"
            data-lado={lugarEn(ejeX, punto.x) > 0.5 ? 'izquierda' : 'derecha'}
            data-alto={lugarEn(ejeY, punto.y) > 0.8 ? '' : undefined}
            style={{ ...enX(punto.x), ...enY(punto.y) }}
            {...siSeToca(pieza, punto.id)}
          >
            <i aria-hidden />
            <b data-valor>{punto.texto}</b>
          </span>
        )}
      </div>
      <span className="formas-grafica__nombre-x">{ejeX.nombre}</span>
    </div>
  );
}
