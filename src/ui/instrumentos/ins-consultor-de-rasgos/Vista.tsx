/**
 * El tipo es una caja dentro de otra, de fuera adentro: la referencia o el puntero, el `const` y la base. Cada pregunta se
 * fija en una sola caja, y en ella se abre un ojo. Debajo están las ocho preguntas con lo que han contestado.
 *
 * Al quitar lo de fuera desaparece esa caja, y se marcan las respuestas que han cambiado.
 */
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { BASES, RASGOS } from '#dominio/instrumentos/ins-consultor-de-rasgos/estado.ts';
import type { Capa, Configuracion, Tipo } from '#dominio/instrumentos/ins-consultor-de-rasgos/estado.ts';
import { mesaDeRasgos } from '#dominio/instrumentos/ins-consultor-de-rasgos/instrumento.ts';
import {
  comoSePregunta,
  idDeCapa,
  idDeRasgo,
  NOMBRE_DE_CAPA,
  respuesta,
} from '#dominio/instrumentos/ins-consultor-de-rasgos/textos.ts';
import { dondeMira, escribir, FORMAS, pelado } from '#dominio/instrumentos/ins-consultor-de-rasgos/tipos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Reparte } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeRasgos>;

const TRAZOS: Readonly<Record<Capa | 'base' | 'ojo', string>> = {
  const: 'M3.5 7.5h9v6h-9ZM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5',
  puntero: 'M2 8h11M9.5 4.5 13 8l-3.5 3.5',
  referencia:
    'M6.5 9.5l3-3M7.2 4.8l1.3-1.3a2.6 2.6 0 0 1 3.9 3.9l-1.3 1.3M4.9 7.3 3.6 8.6a2.6 2.6 0 0 0 3.9 3.9l1.3-1.3',
  'de-lo-que-se-va':
    'M6.5 9.5l3-3M7.2 4.8l1.3-1.3a2.6 2.6 0 0 1 3.9 3.9l-1.3 1.3M4.9 7.3 3.6 8.6a2.6 2.6 0 0 0 3.9 3.9l1.3-1.3',
  base: 'M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11ZM2.5 5 8 7.5 13.5 5M8 7.5v6',
  ojo: 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 6.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Z',
};

/** Una caja dentro de otra, empezando por la de dentro. `mira` es la caja en la que se fija la pregunta. */
function Cajas({
  tipo: { base, capas },
  mira,
  pieza,
}: {
  readonly tipo: Tipo;
  readonly mira: number | null;
  /** Sin ella, las cajas solo guardan el sitio. */
  readonly pieza: Reparte | null;
}) {
  const todas = [
    ...capas.map((capa) => ({ que: capa, nombre: NOMBRE_DE_CAPA[capa] })),
    { que: 'base', nombre: base },
  ] as const;
  return todas.reduceRight<ReactNode>(
    (dentro, { que, nombre }, i) => (
      <span
        className="rasgos__caja"
        data-mirada={mira === i ? '' : undefined}
        data-base={que === 'base' ? '' : undefined}
        {...(pieza === null ? {} : pieza(idDeCapa(i)))}
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d={TRAZOS[mira === i ? 'ojo' : que]} />
        </svg>
        <span className="rasgos__nombre">
          {nombre.split(/(?=<)/u).map((trozo, k) => (
            <Fragment key={k}>
              {k > 0 && <wbr />}
              {trozo}
            </Fragment>
          ))}
        </span>
        {dentro}
      </span>
    ),
    null,
  );
}

function ElTipo({ estado, configuracion, pieza }: Pick<Props, 'estado' | 'configuracion' | 'pieza'>) {
  const ultima = estado.cambian.length === 0 ? RASGOS[estado.hechas - 1] : undefined;
  return (
    <div className="rasgos__tipo" {...pieza('tipo')}>
      <code>{escribir(estado)}</code>
      <div className="rasgos__sitio">
        {pelado(configuracion).map((tipo) => (
          <span key={escribir(tipo)} data-callado aria-hidden>
            <Cajas tipo={tipo} mira={null} pieza={null} />
          </span>
        ))}
        <span>
          <Cajas tipo={estado} mira={ultima === undefined ? null : dondeMira(ultima, estado)} pieza={pieza} />
        </span>
      </div>
    </div>
  );
}

const Preguntas = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="rasgos__preguntas">
    {RASGOS.map((rasgo, i) => (
      <span
        key={rasgo}
        className="rasgos__pregunta"
        data-hecha={i < estado.hechas ? '' : undefined}
        data-ahora={estado.cambian.length === 0 && i === estado.hechas - 1 ? '' : undefined}
        data-cambia={estado.cambian.includes(rasgo) ? '' : undefined}
        {...pieza(idDeRasgo(rasgo))}
      >
        <code>{comoSePregunta(rasgo)}</code>
        <b data-valor>{i < estado.hechas ? respuesta(rasgo, estado) : '?'}</b>
      </span>
    ))}
  </div>
);

const Vista = ({ estado, configuracion, pieza, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-ahora], [data-cambia]">
    <div className="rasgos">
      <ElTipo estado={estado} configuracion={configuracion} pieza={pieza} />
      <Preguntas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

const mismasCapas = (unas: readonly Capa[], otras: readonly Capa[]): boolean =>
  unas.length === otras.length && unas.every((capa, i) => capa === otras[i]);

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'base',
    rotulo: '`T` es',
    opciones: BASES.map((valor) => ({ valor, rotulo: `\`${valor}\`` })),
    leer: ({ base }) => base,
    poner: (configuracion, valor) => ({
      ...configuracion,
      base: BASES.find((una) => una === valor) ?? configuracion.base,
    }),
  },
  {
    clase: 'elegir',
    id: 'forma',
    rotulo: 'Se pregunta por',
    opciones: FORMAS.map(({ id, capas }) => ({
      valor: id,
      rotulo: `\`${escribir({ base: 'int', capas }).replace('int', 'T')}\``,
    })),
    leer: ({ capas }) => FORMAS.find((una) => mismasCapas(una.capas, capas))?.id ?? 'sin-nada',
    poner: (configuracion, valor) => ({
      ...configuracion,
      capas: FORMAS.find(({ id }) => id === valor)?.capas ?? configuracion.capas,
    }),
  },
];

export default registrarVista(mesaDeRasgos, { Vista, ajustes, ajustables: ['quitar-capas'] });
