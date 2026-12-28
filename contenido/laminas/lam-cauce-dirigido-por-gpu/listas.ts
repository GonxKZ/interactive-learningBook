/** Lo que se escribe y se lee en cada fotograma sin salir de la tarjeta: las listas, la orden y las copias que salen. */
import { enElCuadro, plancha } from '#dominio/montaje/cuadro.ts';
import type { Cuadro } from '#dominio/montaje/cuadro.ts';
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que ha contado el programa del capítulo con la cámara quieta. */
export const EN_DUDA = 9361;
export const SE_DIBUJAN = 2702;

/** El pie de todo lo que está en la memoria. */
const pie = (id: string, pieza: string, en: V3, ancho: number, fondo: number, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [ancho, 0.2, fondo], 'resina', { tono: 0.35, ...mas });

/* — Las listas ————————————————————————————————————————————————————————————————————————— */

/** Cada raya son 64 apuntes, los que mira de una vez el sombreador. */
export const DE_UNA_VEZ = 64;
/** Las dos listas tienen las filas igual de largas, y así se ve cuánto más larga es una que otra. */
export const EN_FILA = 43;
const RAYA = { paso: 0.2, ancho: 0.13, largo: 1.1, fila: 1.32 } as const;

/** Una lista, vacía o con sus apuntes. La última raya puede no estar entera. */
export function lista(
  pieza: 'dudosos' | 'visibles',
  [x, y, z]: V3,
  cuantos: number,
  llena: boolean,
  luz: number,
): readonly Solido[] {
  const enteras = Math.floor(cuantos / DE_UNA_VEZ);
  const [completas, sueltas] = [Math.floor(enteras / EN_FILA), enteras % EN_FILA];
  const [ancho, fondo] = [EN_FILA * RAYA.paso, (completas + 1) * RAYA.fila];
  const [izquierda, atras] = [x - ancho / 2, z - fondo / 2];
  const rayas = (cual: string, columna: number, fila: number, cuantas: V3, largo: number): Solido => ({
    ...caja(
      `${pieza}/${cual}`,
      pieza,
      [
        izquierda + (columna + 0.5) * RAYA.paso,
        y + 0.2,
        atras + fila * RAYA.fila + (RAYA.fila - RAYA.largo) / 2 + largo / 2,
      ],
      [RAYA.ancho, 0.1, largo],
      'papel',
      { canto: 0.01, luz },
    ),
    copias: { cuantas, paso: [RAYA.paso, 0, RAYA.fila] },
  });
  const ultima = (RAYA.largo * (cuantos % DE_UNA_VEZ)) / DE_UNA_VEZ;
  return [
    pie(pieza, pieza, [x, y, z], ancho + 0.5, fondo + 0.3),
    ...(llena
      ? [
          ...(completas === 0 ? [] : [rayas('filas', 0, 0, [EN_FILA, 1, completas], RAYA.largo)]),
          rayas('sueltas', 0, completas, [sueltas, 1, 1], RAYA.largo),
          rayas('ultima', sueltas, completas, [1, 1, 1], ultima),
        ]
      : []),
  ];
}

/* — El sombreador ——————————————————————————————————————————————————————————————————————— */

/** Uno de sus dos lanzamientos: una tanda de 64 hilos, cada uno con su objeto. */
export function lanzamiento(
  pieza: 'descarte/ayer' | 'descarte/hoy',
  [x, y, z]: V3,
  luces: readonly number[],
): readonly Solido[] {
  return [
    caja(pieza, pieza, [x, y, z], [3.1, 0.35, 3.1], 'oxido', { tono: -0.55 }),
    {
      ...caja(`${pieza}/hilos`, pieza, [x - 1.26, y + 0.35, z - 1.26], [0.27, 0.14, 0.27], 'papel'),
      copias: {
        cuantas: [8, 1, 8],
        paso: [0.36, 0, 0.36],
        luces: Uint8Array.from(luces),
        edicion: luces.reduce((suma, luz) => suma + luz, 0),
      },
    },
  ];
}

/* — La orden ——————————————————————————————————————————————————————————————————————————— */

const COLUMNAS = [2.7, 3.5, 1.4, 6.3] as const;
const HUECO = 0.15;
const [FILA, MARGEN] = [1.8, 0.1];
/** Lo que mide el tablero de las dos órdenes. */
export const TABLERO = {
  ancho: COLUMNAS.reduce((suma, una) => suma + una, 0) + HUECO * 3 + 2 * MARGEN,
  alto: 2 * FILA + HUECO + 2 * MARGEN,
} as const;

/**
 * Las dos órdenes, cada una con sus cuatro números: vértices de una copia, copias, primer vértice y primera copia. Las
 * parejas de la segunda van en la lista detrás de todas las que puede haber en la primera.
 */
export const ordenes = (cuadro: Cuadro, copias: number, luz: number): readonly Solido[] => [
  plancha('orden', 'orden', cuadro, 0.2, 'resina', { tono: 0.35 }),
  ...[
    ['384', String(copias), '0', '0'],
    ['384', '0', '0', '120 000'],
  ].flatMap((numeros, cual) =>
    numeros.map((texto, i) => {
      const antes = COLUMNAS.slice(0, i).reduce((suma, una) => suma + una + HUECO, MARGEN);
      const ancho = COLUMNAS[i] ?? 0;
      return plancha(
        `orden/${String(cual)}/${String(i)}`,
        'orden',
        {
          en: enElCuadro(cuadro, antes + (ancho - TABLERO.ancho) / 2, (cual - 0.5) * (FILA + HUECO), 0.2),
          ancho,
          alto: FILA,
          grados: cuadro.grados,
        },
        0.3,
        'papel',
        {
          tono: i === 1 ? 0.25 : -0.25,
          luz: cual === 0 && i === 1 ? luz : 0,
          impresos: [letra(texto, 1.7)],
        },
      );
    }),
  ),
];

/* — La llamada —————————————————————————————————————————————————————————————————————————— */

/** Un mazo con las copias de la llamada, una carta por cada cien. En la de encima están los triángulos de un grupo. */
export function mazo([x, y, z]: V3, copias: number, luz: number): readonly Solido[] {
  const [lado, grosor] = [2.7, 0.07];
  const cartas = Math.max(1, Math.round(copias / 100));
  const cima = y + 0.2 + cartas * grosor;
  // Es la parte de abajo de una fachada: 8 por 8 cuadros, cada uno partido en dos.
  const [cuadros, borde] = [8, lado / 2 - 0.15];
  const cuadro = (2 * borde) / cuadros;
  const raya = (id: string, desde: readonly [number, number], hasta: readonly [number, number]): Solido => ({
    id: `mazo/${id}`,
    pieza: 'dibujo',
    forma: 'hilo',
    en: [x - borde + desde[0] * cuadro, cima, z - borde + desde[1] * cuadro],
    hasta: [x - borde + hasta[0] * cuadro, cima, z - borde + hasta[1] * cuadro],
    radio: 0.022,
    material: 'plastico',
    luz,
  });
  return [
    pie('mazo', 'dibujo', [x, y, z], lado + 0.7, lado + 0.7),
    {
      ...caja('mazo/cartas', 'dibujo', [x, y + 0.2, z], [lado, grosor * 0.8, lado], 'papel', {
        canto: 0.01,
        luz,
      }),
      copias: { cuantas: [1, cartas, 1], paso: [0, grosor, 0] },
    },
    ...Array.from({ length: cuadros + 1 }, (_, i) => [
      raya(`ancho/${String(i)}`, [0, i], [cuadros, i]),
      raya(`alto/${String(i)}`, [i, 0], [i, cuadros]),
    ]).flat(),
    ...Array.from({ length: 2 * cuadros - 1 }, (_, i) =>
      raya(
        `partidos/${String(i)}`,
        [Math.max(0, i + 1 - cuadros), Math.min(cuadros, i + 1)],
        [Math.min(cuadros, i + 1), Math.max(0, i + 1 - cuadros)],
      ),
    ),
  ];
}
