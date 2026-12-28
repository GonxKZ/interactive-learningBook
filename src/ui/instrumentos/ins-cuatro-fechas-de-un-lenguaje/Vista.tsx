/**
 * Una tabla de fechas que se ordena por la columna que se toque. A su izquierda, un hilo por lenguaje va de donde estaba a
 * donde ha quedado, y cada cruce es una pareja que se ha dado la vuelta.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLasFechas } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/instrumento.ts';
import {
  esFechada,
  FECHAS,
  LENGUAJES,
} from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/lenguajes.ts';
import type { Fecha, IdLenguaje } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/lenguajes.ts';
import { NOMBRE_DE_FECHA } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { crucesDe, hilosDe, trazoDe } from './hilos.ts';

type Props = PropsDeVista<typeof mesaDeLasFechas>;

/** Lo que cabe encima de un año en un teléfono. La ficha de cada fecha lo dice entero. */
const COLUMNAS: Readonly<Record<Fecha, string>> = {
  invencion: 'empezó',
  primera: 'funcionó',
  norma: 'tuvo norma',
  adopcion: 'se usó fuera',
};
/** Los puntos del dibujo de los hilos: lo que mide a lo ancho y lo que mide cada renglón. */
const [ANCHO, ALTO] = [100, 24];

const medidas = (suyas: Readonly<Record<`--${string}`, number>>): CSSProperties => ({ ...suyas });
const idDe = (cual: IdLenguaje): IdPieza => `pila/${cual}`;

/** Por la que se ha ordenado, y por la que se había ordenado antes. */
const marcaDe = ({ por, antes }: Props['estado'], fecha: Fecha): 'ahora' | 'antes' | undefined =>
  fecha === por ? 'ahora' : fecha === antes ? 'antes' : undefined;

function Cabecera({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  return (
    <div className="trenza-cabecera" data-fijo="">
      <span className="trenza-nombre" {...pieza('pila')}>
        {estado.orden.length} fichas
      </span>
      {FECHAS.map((fecha) =>
        actuar === null ? (
          <span key={fecha} className="trenza-columna" data-marca={marcaDe(estado, fecha)}>
            {COLUMNAS[fecha]}
          </span>
        ) : (
          <button
            key={fecha}
            type="button"
            className="trenza-columna"
            data-marca={marcaDe(estado, fecha)}
            aria-pressed={fecha === estado.por}
            aria-label={`${COLUMNAS[fecha]}: ordenar por ${NOMBRE_DE_FECHA[fecha]}`}
            onClick={() => {
              if (fecha !== estado.por) actuar({ tipo: 'ordena', por: fecha });
            }}
          >
            {COLUMNAS[fecha]}
          </button>
        ),
      )}
    </div>
  );
}

function Hilos({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const hilos = hilosDe(estado, anterior?.orden);
  const cruces = crucesDe(hilos);
  const alto = estado.orden.length * ALTO;
  return (
    <div className="trenza-hilos" {...pieza('cruces')}>
      <span className="trenza-cuenta">
        <b data-valor>{estado.antes === null ? '—' : cruces.length}</b>
        {estado.antes !== null && (cruces.length === 1 ? 'cruce' : 'cruces')}
      </span>
      <svg viewBox={`0 0 ${ANCHO} ${alto}`} preserveAspectRatio="none" aria-hidden focusable="false">
        {hilos.map((hilo) => (
          <path key={hilo.cual} data-vale={hilo.vale ? '' : undefined} d={trazoDe(hilo, ANCHO, ALTO)} />
        ))}
      </svg>
      {cruces.map(({ x, y }, i) => (
        <i key={i} className="trenza-cruce" style={medidas({ '--x': x, '--y': y + 0.5 })} />
      ))}
    </div>
  );
}

function Ficha({ cual, estado, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: IdLenguaje }) {
  const { nombre, marcas } = LENGUAJES[cual];
  return (
    <div className="trenza-ficha" {...pieza(idDe(cual))}>
      <span className="trenza-nombre">{nombre}</span>
      {FECHAS.map((fecha) => {
        const marca = marcas[fecha];
        return (
          <span
            key={fecha}
            className="trenza-fecha"
            data-marca={marcaDe(estado, fecha)}
            data-falta={esFechada(marca) ? undefined : marca.falta}
            {...pieza(`${idDe(cual)}/${fecha}`)}
          >
            {esFechada(marca) ? marca.ano : marca.falta === 'no-hay' ? '—' : '?'}
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza, actuar }: Props) {
  const { orden } = estado;
  const faltan = orden.flatMap((cual) =>
    FECHAS.flatMap((fecha) => {
      const marca = LENGUAJES[cual].marcas[fecha];
      return esFechada(marca) ? [] : [marca.falta];
    }),
  );
  return (
    <Dibujo paso={paso} mira=".trenza-cabecera">
      <div className="trenza" style={medidas({ '--fichas': orden.length })}>
        <Cabecera estado={estado} pieza={pieza} actuar={actuar} />
        <Hilos estado={estado} anterior={anterior} pieza={pieza} />
        <div className="trenza-fichas">
          {orden.map((cual) => (
            <Ficha key={cual} cual={cual} estado={estado} pieza={pieza} />
          ))}
        </div>
      </div>
      {faltan.length > 0 && (
        <p className="trenza-leyenda">
          <span>— no tiene</span>
          <span>? no se sabe</span>
        </p>
      )}
    </Dibujo>
  );
}

// Son doce renglones que se tocan: en un teléfono se llevan la página, y el título va en la de delante.
export default registrarVista(mesaDeLasFechas, { Vista, altoFijo: true });
