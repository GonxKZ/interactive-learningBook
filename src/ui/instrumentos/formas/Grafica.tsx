/** Curvas con sus dos ejes, cada una con su trazo y su nombre, y el punto que se está mirando. */
import type { ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { letrasDe, siSeToca } from './comun.ts';
import type { Medidas, Reparte } from './comun.ts';
import { lugarEn, numerosDe } from './ejes.ts';
import type { Eje } from './ejes.ts';

export interface Serie {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly puntos: readonly (readonly [x: number, y: number])[];
  /** Lo que se ha medido va en puntos sueltos: entre uno y otro no se sabe lo que pasa. */
  readonly sueltos?: true;
}

/** Un sitio del eje de abajo que hay que reconocer en la curva: hasta dónde cabe algo, o cuándo cambia. */
export interface Raya {
  readonly x: number;
  readonly nombre: string;
}

export interface EjeEscrito extends Eje {
  /** Qué mide, con su unidad: «Núcleos», «Tiempo, en ns». */
  readonly nombre: string;
  readonly escribir: (numero: number) => string;
  /** De qué número son las potencias que se escriben, si multiplica. */
  readonly base?: number;
  /** Los que se escriben, si los redondos no son los que se miran: 1, 4, 8, 12 y 16 hilos. */
  readonly numeros?: readonly number[];
}

export interface PuntoMirado {
  readonly id?: IdPieza;
  readonly x: number;
  /** Si pasa del final del eje, el punto se queda en el borde y señala hacia arriba. */
  readonly y: number;
  /** Lo que se lee a su lado: «8 núcleos: 4,7». Hasta unas 25 letras, que es lo que cabe en un teléfono. */
  readonly texto: string;
}

export function Grafica({
  id,
  series,
  ejeX,
  ejeY,
  rayas,
  punto,
  letrasDeY,
  resto,
  restoEnMedia = resto,
  pieza,
  children,
  debajo,
}: {
  /** La curva entera, si se toca. */
  readonly id?: IdPieza;
  readonly series: readonly Serie[];
  readonly ejeX: EjeEscrito;
  readonly ejeY: EjeEscrito;
  /** Si las hay en algún momento, se pasa siempre, aunque sea vacía: así se les guarda el sitio y nada se mueve. */
  readonly rayas?: readonly Raya[];
  readonly punto?: PuntoMirado;
  /** Las letras del número más largo del eje de la izquierda. */
  readonly letrasDeY: number;
  /** Lo que ocupa todo lo demás del dibujo, en `rem`: la curva se queda con el alto que sobre en su página. */
  readonly resto?: number;
  /** Lo mismo en media hoja, si allí ocupa más porque los renglones se parten. */
  readonly restoEnMedia?: number | undefined;
  readonly pieza: Reparte;
  /** Lo que se pone encima de la curva, medido con su caja. */
  readonly children?: ReactNode;
  /** Lo que va debajo y se mide con el mismo eje: empieza y acaba donde él. */
  readonly debajo?: ReactNode;
}) {
  const medidas: Medidas = {
    '--de-y': letrasDeY,
    ...(resto !== undefined && {
      '--resto': `${resto}rem`,
      '--resto-en-media': `${restoEnMedia ?? resto}rem`,
    }),
  };
  const camino = ({ puntos, sueltos }: Serie): string =>
    puntos
      .map(([x, y], i) => {
        const sitio = `${(lugarEn(ejeX, x) * 100).toFixed(2)} ${((1 - lugarEn(ejeY, y)) * 100).toFixed(2)}`;
        // Un trazo que acaba donde empieza y tiene los extremos redondos es un punto, por mucho que se estire la caja.
        return sueltos ? `M${sitio} L${sitio}` : `${i === 0 ? 'M' : 'L'}${sitio}`;
      })
      .join(' ');
  /** Con la curva llegando de arriba, o casi en el borde, lo del punto se escribe debajo: encima la taparía. */
  const vaDebajo = ({ x, y }: PuntoMirado): boolean => {
    const antes = series[0]?.puntos.findLast((otro) => otro[0] < x);
    return lugarEn(ejeY, y) > 0.8 || (antes !== undefined && antes[1] > y);
  };
  const enX = (x: number): Medidas => ({ '--x': lugarEn(ejeX, x) });
  const enY = (y: number): Medidas => ({ '--y': 1 - lugarEn(ejeY, y) });
  const delPunto = ({ x, y, texto }: PuntoMirado): Medidas => ({
    ...enX(x),
    ...enY(y),
    '--letras': letrasDe(texto),
  });
  return (
    <div className="formas-grafica" style={medidas}>
      {/* Una sola curva no se confunde con otra: ya la nombran los ejes. */}
      {(series.length > 1 || series.some((serie) => serie.id !== undefined)) && (
        <p className="formas-grafica__leyenda">
          {series.map((serie, trazo) => (
            <span
              key={serie.nombre}
              data-trazo={trazo}
              data-sueltos={serie.sueltos}
              {...siSeToca(pieza, serie.id)}
            >
              <i aria-hidden />
              {serie.nombre}
            </span>
          ))}
        </p>
      )}
      <span className="formas-grafica__nombre-y">{ejeY.nombre}</span>
      <div
        className="formas-grafica__caja"
        data-rayas={rayas === undefined ? undefined : ''}
        data-cede={resto === undefined ? undefined : ''}
        {...siSeToca(pieza, id)}
      >
        {(ejeY.numeros ?? numerosDe(ejeY, 4, ejeY.base)).map((y) => (
          <i key={y} className="formas-grafica__y" style={enY(y)}>
            <b>{ejeY.escribir(y)}</b>
          </i>
        ))}
        {(ejeX.numeros ?? numerosDe(ejeX, 5, ejeX.base)).map((x) => (
          <i key={x} className="formas-grafica__x" style={enX(x)}>
            <b>{ejeX.escribir(x)}</b>
          </i>
        ))}
        {rayas?.map(({ x, nombre }) => (
          <i key={nombre} className="formas-grafica__raya" style={enX(x)}>
            <b>{nombre}</b>
          </i>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {series.map((serie, trazo) => (
            <path key={serie.nombre} data-trazo={trazo} data-sueltos={serie.sueltos} d={camino(serie)} />
          ))}
        </svg>
        {children}
        {punto !== undefined && (
          <span
            className="formas-grafica__punto"
            data-debajo={vaDebajo(punto) ? '' : undefined}
            data-fuera={punto.y > ejeY.hasta ? '' : undefined}
            style={delPunto(punto)}
            {...siSeToca(pieza, punto.id)}
          >
            <i aria-hidden />
            <b data-valor>{punto.texto}</b>
          </span>
        )}
      </div>
      <span className="formas-grafica__nombre-x">{ejeX.nombre}</span>
      {debajo !== undefined && <div className="formas-grafica__debajo">{debajo}</div>}
    </div>
  );
}
