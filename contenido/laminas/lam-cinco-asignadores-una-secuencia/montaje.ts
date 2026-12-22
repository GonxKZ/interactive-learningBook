/**
 * Lo que ocupa cada asignador cuando hay más objetos vivos, en cinco torres.
 *
 * El volumen es la memoria. Todas las torres tienen la misma base, y cada 4 unidades de altura son 64 KiB. Delante,
 * en el suelo, hay una ficha de papel por cada paso de la lista de peticiones, 5724 en total. Ejes del motor: x a la
 * derecha, y hacia arriba, z hacia quien mira. Cada unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Medida {
  readonly id: string;
  readonly nombre: string;
  /** Bytes que el programa había pedido y seguía usando. */
  readonly vivo: number;
  /** Bytes que se pierden en los bloques entregados. */
  readonly dentro: number;
  /** Bytes sin usar de las páginas que ya tienen marco. */
  readonly fuera: number;
}

/** La salida de `arenas-pools-y-slabs/cinco`. Una prueba comprueba que son los mismos números. */
export const ASIGNADORES: readonly Medida[] = [
  { id: 'arena', nombre: 'arena', vivo: 29_788, dentro: 1892, fuera: 300_096 },
  { id: 'pool', nombre: 'pool', vivo: 29_788, dentro: 91_044, fuera: 6144 },
  { id: 'slabs', nombre: 'slabs', vivo: 29_788, dentro: 1892, fuera: 13_376 },
  { id: 'buddy', nombre: 'buddy', vivo: 29_788, dentro: 4228, fuera: 15_136 },
  { id: 'malloc', nombre: 'malloc', vivo: 29_788, dentro: 2372, fuera: 4704 },
];

export const PASOS = 5724;
export const BYTES_POR_PLACA = 65_536;
export const ALTO_POR_PLACA = 4;

export interface Estado {
  /** Cuánto se han levantado las torres, de 0 a 1. */
  readonly crecido: number;
}

export const REPOSO: Estado = { crecido: 1 };

/** Antes de recorrer la lista nadie tiene nada. En los demás pasos se está ya en el momento de más objetos vivos. */
const PASOS_DE = {
  'donde-se-va-la-memoria': [{ crecido: 0 }, REPOSO, REPOSO, REPOSO, REPOSO, REPOSO, REPOSO, REPOSO],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const LADO = 4;
const ENTRE_TORRES = 8;
const PEANA = 0.3;
/** Lo que mide menos se ve como una raya. Una pestaña que sobresale permite cogerlo. */
const SE_COGE = 0.2;

const enX = (lugar: number): number => (lugar - (ASIGNADORES.length - 1) / 2) * ENTRE_TORRES;

/** De abajo arriba: lo vivo, que mide igual en las cinco, y encima lo que cada uno pierde. */
const CAPAS = [
  { clase: 'vivo', tono: 0.2, luz: 1, aparte: 0 },
  { clase: 'dentro', tono: -0.3, luz: 0, aparte: 2.5 },
  { clase: 'fuera', tono: 0, luz: 0, aparte: 5 },
] as const;

function torre(medida: Medida, lugar: number, crecido: number): readonly Solido[] {
  const { id, nombre } = medida;
  const x = enX(lugar);
  let base = PEANA;
  const capas = CAPAS.flatMap(({ clase, tono, luz, aparte }, puesto): readonly Solido[] => {
    const alto = (medida[clase] / BYTES_POR_PLACA) * ALTO_POR_PLACA * crecido;
    if (alto === 0) return [];
    const capa = {
      id: `${id}-${clase}`,
      pieza: `${id}/${clase}`,
      forma: 'caja',
      en: [x, base, 0],
      mide: [LADO, alto, LADO],
      material: clase === 'vivo' ? 'dato' : 'papel',
      tono,
      luz,
      aparte: [0, aparte, 0],
      turno: 1 - puesto / CAPAS.length,
    } as const;
    base += alto;
    if (alto >= SE_COGE) return [capa];
    return [
      capa,
      {
        ...capa,
        id: `${capa.id}-pestaña`,
        en: [x + LADO / 2 + 0.6, capa.en[1], 0],
        mide: [1.2, Math.max(alto, 0.05), 1],
      },
    ];
  });
  return [
    {
      id,
      pieza: id,
      forma: 'caja',
      en: [x, 0, 0.7],
      mide: [LADO + 1.4, PEANA, LADO + 2.8],
      material: 'carton',
      impresos: [{ texto: nombre, en: [0, 2.6], cuerpo: 0.9 }],
      turno: 0,
    },
    ...capas,
  ];
}

const COLUMNAS = 108;
const FILAS = PASOS / COLUMNAS;
const ENTRE_FICHAS = 0.34;

/** Una ficha por cada paso. La lista entera es la misma para los cinco. */
const SECUENCIA: Solido = {
  id: 'secuencia',
  pieza: 'secuencia',
  forma: 'caja',
  en: [(-(COLUMNAS - 1) / 2) * ENTRE_FICHAS, 0, 7],
  mide: [0.26, 0.05, 0.14],
  material: 'papel',
  copias: { cuantas: [COLUMNAS, 1, FILAS], paso: [ENTRE_FICHAS, 0, 0.2] },
  turno: 0,
};

export const montaje = ({ crecido }: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 6, 4], distancia: 62, grados: -20, altura: 28 },
  solidos: [...ASIGNADORES.flatMap((medida, lugar) => torre(medida, lugar, crecido)), SECUENCIA],
});
