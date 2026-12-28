/** Lo que se puede señalar: la versión de cada compilador, lo que tienen los dos y cada una de las novedades. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { COMPILADORES } from './estado.ts';
import type { Compilador, Estado } from './estado.ts';
import { comoEsta, lasDeLosDos, lasQueTiene, llegadaDe, NOVEDADES } from './novedades.ts';
import type { Novedad } from './novedades.ts';
import { idDeCompilador, idDeNovedad, NOMBRE } from './textos.ts';

const TABLA: Readonly<Record<Compilador, { readonly recurso: string; readonly lugar: string }>> = {
  gcc: { recurso: '07-spec-2026-gcc-cxx-status', lugar: '«C++26 Language Features»' },
  clang: { recurso: '07-spec-2026-clang-cxx-status', lugar: '«C++2c implementation status»' },
};

/** Los que se están mirando. */
export const losQueSeMiran = ({ sube }: Pick<Estado, 'sube'>): readonly Compilador[] =>
  sube === 'los-dos' ? COMPILADORES : [sube];

export const primerNivel = (estado: Estado): readonly IdPieza[] => [
  ...losQueSeMiran(estado).map(idDeCompilador),
  ...(estado.sube === 'los-dos' ? ['comunes'] : []),
  ...NOVEDADES.map(({ id }) => idDeNovedad(id)),
];

/** En qué versión llega, según la tabla. */
function cuando(cual: Compilador, uno: Novedad): string {
  const suyas = uno[cual];
  const deQueManera = ({ como, pide }: (typeof suyas)[number]): string => {
    if (pide !== undefined) return `, ${pide}`;
    return como === 'a medias' ? ', a medias' : '';
  };
  return suyas.length === 0
    ? 'a ninguna versión'
    : suyas.map((llegada) => `a la ${llegada.desde}${deQueManera(llegada)}`).join(', y ');
}

function novedadViva(estado: Estado, uno: Novedad): PiezaViva {
  const miran = losQueSeMiran(estado);
  const notas = miran.flatMap((cual) => {
    const nota = llegadaDe(cual, estado[cual], uno)?.nota;
    return nota === undefined ? [] : [`${NOMBRE[cual]}. ${nota}`];
  });
  const dice = notas.length === 0 ? 'Es lo que dice la tabla de cada compilador.' : notas.join(' ');
  return {
    id: idDeNovedad(uno.id),
    padre: null,
    nombre: uno.nombre.replace(/^\p{Ll}/u, (letra) => letra.toUpperCase()),
    categoria: 'implementacion',
    valor: miran.map((cual) => `${NOMBRE[cual]}, ${comoEsta(cual, estado[cual], uno)}`).join('; '),
    explicacion: uno.otraTabla === undefined ? dice : `${dice} ${uno.otraTabla}`,
    cifras: [
      { nombre: 'Su documento', valor: uno.documento, categoria: 'norma' },
      ...miran.map(
        (cual) =>
          ({
            nombre: `En ${NOMBRE[cual]} llega`,
            valor: cuando(cual, uno),
            categoria: 'implementacion',
          }) as const,
      ),
    ],
    cita: { recurso: TABLA[miran[0] ?? 'gcc'].recurso, lugar: uno.documento },
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const cual = losQueSeMiran(estado).find((uno) => idDeCompilador(uno) === id);
  if (cual !== undefined) {
    return {
      id,
      padre: null,
      nombre: `${NOMBRE[cual]} ${estado[cual]}`,
      categoria: 'implementacion',
      valor: `${lasQueTiene(cual, estado[cual]).length} de ${NOVEDADES.length}`,
      explicacion:
        'Las que esa versión acepta con `-std=c++26`, enteras o a medias. Que una versión esté en la tabla no quiere decir que haya salido.',
      cita: TABLA[cual],
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'comunes' && estado.sube === 'los-dos') {
    return {
      id,
      padre: null,
      nombre: 'Las que valen en los dos',
      categoria: 'implementacion',
      valor: `${lasDeLosDos(estado).length} de ${NOVEDADES.length}`,
      explicacion: 'Las que puede usar un programa que se compile con estas dos versiones.',
      partes: [],
      relaciones: COMPILADORES.map((uno) => ({
        tipo: 'necesita',
        hacia: idDeCompilador(uno),
        explicacion: 'Tiene que tenerla también él.',
      })),
    };
  }
  const suya = NOVEDADES.find((uno) => idDeNovedad(uno.id) === id);
  return suya === undefined ? null : novedadViva(estado, suya);
}
