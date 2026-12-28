/**
 * Una regla con una raya por cada unidad de las que se piden, y el tiempo puesto donde cae, con una línea a trazos que baja
 * por todas las filas. Cada fila es una manera de pasarlo. Al probarla sale una flecha hasta la raya a la que va, o un punto
 * si se queda donde estaba.
 */
import { Fragment } from 'react';
import { MANERAS, UNIDADES } from '#dominio/instrumentos/ins-unidades-chrono/estado.ts';
import type { Configuracion, Manera, Unidad } from '#dominio/instrumentos/ins-unidades-chrono/estado.ts';
import { mesaDeUnidades } from '#dominio/instrumentos/ins-unidades-chrono/instrumento.ts';
import { conDecimales, loQueSale } from '#dominio/instrumentos/ins-unidades-chrono/reglas.ts';
import {
  codigoDe,
  declaracion,
  enPlural,
  escribirNumero,
  idDeManera,
} from '#dominio/instrumentos/ins-unidades-chrono/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { dondeCae, rayasDe, saltoDe } from './regla.ts';

type Props = PropsDeVista<typeof mesaDeUnidades>;

/** Si no cabe, se parte antes de un ángulo. */
const Codigo = ({ children }: { readonly children: string }) => (
  <code>
    {children.split(/(?=<)/u).map((trozo, i) => (
      <Fragment key={i}>
        {i > 0 && <wbr />}
        {trozo}
      </Fragment>
    ))}
  </code>
);

// — La regla —————————————————————————————————————————————————————————————————————————————————————

/** Con números más largos se pisarían, y se escribe solo el de la raya en la que cae. */
const CABEN = 5;

function haciaElCero(exacto: number): string {
  if (exacto === 0) return '\u00A0';
  return exacto > 0 ? '← hacia el 0' : 'hacia el 0 →';
}

function Regla({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const rayas = rayasDe(estado);
  const largos = rayas.some((raya) => escribirNumero(raya).length > CABEN);
  return (
    <div className="chrono__regla" {...pieza('regla')}>
      <span className="chrono__rayas">
        {rayas.map((raya, i) => {
          const sitio: Medidas = { '--en': i / (rayas.length - 1) };
          return largos && i !== 1 ? null : (
            <small key={raya} style={sitio} data-cero={raya === 0 ? '' : undefined}>
              {escribirNumero(raya)}
            </small>
          );
        })}
      </span>
      <small className="chrono__hacia">{haciaElCero(conDecimales(estado))}</small>
    </div>
  );
}

// — Las seis líneas ——————————————————————————————————————————————————————————————————————————————

function Linea({ estado, manera, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly manera: Manera }) {
  const lugar = MANERAS.indexOf(manera);
  const probada = lugar < estado.probadas;
  const sale = loQueSale(manera, estado);
  const salto = probada ? saltoDe(manera, estado) : null;
  const dice = sale === null ? 'no compila' : `${escribirNumero(sale)} ${estado.a}`;
  const cae: Medidas = { '--cae': dondeCae(estado) };
  const medidas: Medidas = salto === null ? {} : { '--desde': salto.desde, '--largo': salto.largo };
  return (
    <div
      className="chrono__linea"
      data-ahora={lugar === estado.probadas - 1 ? '' : undefined}
      data-roto={probada && sale === null ? '' : undefined}
      {...pieza(idDeManera(manera))}
    >
      <Codigo>{codigoDe(manera, estado)}</Codigo>
      <span className="chrono__pista" style={cae}>
        {salto !== null && (
          <i className="chrono__salto" data-hacia={salto.hacia} style={medidas} aria-hidden />
        )}
      </span>
      <span className="chrono__sale">
        <b data-callado aria-hidden>
          {dice}
        </b>
        <b data-valor>{probada ? dice : '?'}</b>
      </span>
    </div>
  );
}

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora]">
    <div className="chrono">
      <span className="chrono__tiempo" {...pieza('tiempo')}>
        <Codigo>{declaracion(estado)}</Codigo>
      </span>
      <Regla estado={estado} pieza={pieza} />
      {MANERAS.map((manera) => (
        <Linea key={manera} estado={estado} manera={manera} pieza={pieza} />
      ))}
    </div>
  </Dibujo>
);

const unidades = UNIDADES.map((valor) => ({ valor, rotulo: enPlural(valor) }));
const unidadDe = (valor: string, siNo: Unidad): Unidad => UNIDADES.find((una) => una === valor) ?? siNo;

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'cuenta',
    rotulo: 'Cuántos hay',
    minimo: -3000,
    maximo: 3000,
    salto: 50,
    escribir: escribirNumero,
    leer: ({ cuenta }) => cuenta,
    poner: (configuracion, cuenta) => ({ ...configuracion, cuenta }),
  },
  {
    clase: 'elegir',
    id: 'de',
    rotulo: 'Son',
    opciones: unidades,
    leer: ({ de }) => de,
    poner: (configuracion, valor) => ({ ...configuracion, de: unidadDe(valor, configuracion.de) }),
  },
  {
    clase: 'elegir',
    id: 'a',
    rotulo: 'Se pasan a',
    opciones: unidades,
    leer: ({ a }) => a,
    poner: (configuracion, valor) => ({ ...configuracion, a: unidadDe(valor, configuracion.a) }),
  },
];

export default registrarVista(mesaDeUnidades, { Vista, ajustes, ajustables: ['tu-tiempo'] });
