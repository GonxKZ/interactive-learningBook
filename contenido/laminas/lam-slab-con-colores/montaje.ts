/**
 * Cuatro slabs y la caché de datos L1, puestos de modo que se vea de dónde sale el problema.
 *
 * Una unidad son 64 bytes, lo que mide una línea de caché. Una página tiene 64 líneas y la L1 tiene 64 conjuntos,
 * así que los slabs y la caché miden lo mismo de lado a lado, y cada línea cae en el conjunto que tiene justo
 * delante. Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Cada unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const BYTES_DE_SLAB = 4096;
export const BYTES_DE_OBJETO = 200;
export const BYTES_DE_FICHA = 32;
export const OBJETOS = Math.floor((BYTES_DE_SLAB - BYTES_DE_FICHA) / BYTES_DE_OBJETO);
/** Lo que queda sin usar en cada slab. */
export const sobra = BYTES_DE_SLAB - BYTES_DE_FICHA - OBJETOS * BYTES_DE_OBJETO;

const LINEA = 64;
const CONJUNTOS = 64;
const VIAS = 8;
const SLABS = 4;

export interface Estado {
  /** De cuántos slabs se ha leído ya el primer objeto, de 0 a 4. */
  readonly leidos: number;
  /** Si los slabs se turnan entre los dos colores o empiezan todos en el byte 0. */
  readonly repartidos: boolean;
  /** Por dónde va la dirección del objeto que se libera, del segundo slab a la lista. `null` si no se libera nada. */
  readonly libera?: 'objeto' | 'pagina' | 'ficha' | 'lista' | null;
}

export const REPOSO: Estado = { leidos: 4, repartidos: true };

/** De qué slabs se ha leído ya, o por dónde va lo que se libera, al llegar a cada paso. */
const PASOS = {
  'dos-primeros-objetos': ([0, 0, 1, 1, 1, 2] as const).map((leidos) => ({ ...REPOSO, leidos })),
  'liberar-sin-buscar': (['objeto', 'pagina', 'ficha', 'lista'] as const).map((libera) => ({
    ...REPOSO,
    leidos: 0,
    libera,
  })),
} as const satisfies Readonly<Record<string, readonly Estado[]>>;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const esCorrido = (slab: number): boolean => slab % 2 === 1;

/** En qué línea de su página empieza el primer objeto. Es también el conjunto al que va. */
const lineaDe = (slab: number, repartidos: boolean): number =>
  repartidos && esCorrido(slab) ? sobra / LINEA : 0;

/** Los conjuntos que guardan alguno de los primeros objetos, con cuántos guarda cada uno. */
export function conjuntosOcupados({ leidos, repartidos }: Estado): readonly (readonly [number, number])[] {
  const cuentas = new Map<number, number>();
  for (let slab = 0; slab < leidos; slab += 1) {
    const conjunto = lineaDe(slab, repartidos);
    cuentas.set(conjunto, (cuentas.get(conjunto) ?? 0) + 1);
  }
  return [...cuentas];
}

const IZQUIERDA = -CONJUNTOS / 2;
const FONDO_DE_SLAB = 3;
const ALTO_DE_TABLA = 0.2;
/** Hueco entre un objeto y el siguiente, para que se distingan. */
const RENDIJA = 0.12;

const enUnidades = (bytes: number): number => bytes / LINEA;
const sitioDe = (slab: number): number => -13 + slab * 4.6;

/** Una caja que va del byte `desde` al byte `hasta` de su slab. */
function trozo(
  slab: number,
  { desde, hasta, alto }: { readonly desde: number; readonly hasta: number; readonly alto: number },
): { readonly forma: 'caja'; readonly en: V3; readonly mide: V3 } {
  const ancho = enUnidades(hasta - desde);
  return {
    forma: 'caja',
    en: [IZQUIERDA + enUnidades(desde) + ancho / 2, ALTO_DE_TABLA, sitioDe(slab)],
    mide: [ancho - Math.min(RENDIJA, ancho / 4), alto, FONDO_DE_SLAB - 0.4],
  };
}

/** El slab del que se libera un objeto, y cuál de los diecinueve que siguen al primero. */
const DE_DONDE_LIBERA = 1;
const CUAL_LIBERA = 11;

function solidosDelSlab(slab: number, { leidos, repartidos, libera }: Estado): readonly Solido[] {
  const enEste = slab === DE_DONDE_LIBERA ? libera : null;
  const pieza = esCorrido(slab) ? 'slab-corrido' : 'slab-recto';
  const corrido = lineaDe(slab, repartidos) * LINEA;
  const finDeObjetos = corrido + OBJETOS * BYTES_DE_OBJETO;
  const primero = trozo(slab, { desde: corrido, hasta: corrido + BYTES_DE_OBJETO, alto: 0.9 });
  return [
    {
      id: `slab-${slab}`,
      pieza,
      forma: 'caja',
      en: [0, 0, sitioDe(slab)],
      mide: [CONJUNTOS, ALTO_DE_TABLA, FONDO_DE_SLAB],
      material: 'carton',
      luz: enEste === 'pagina' ? 1 : 0,
      turno: 0,
    },
    {
      ...primero,
      id: `slab-${slab}-primero`,
      pieza: `${pieza}/primero`,
      material: 'papel',
      tono: 0.3,
      luz: slab < leidos ? 1 : 0,
      aparte: [0, 5, 0],
      turno: 0.2,
    },
    {
      ...primero,
      id: `slab-${slab}-objetos`,
      pieza: `${pieza}/objetos`,
      en: [primero.en[0] + enUnidades(BYTES_DE_OBJETO), ALTO_DE_TABLA, sitioDe(slab)],
      material: 'papel',
      copias: {
        cuantas: [OBJETOS - 1, 1, 1],
        paso: [enUnidades(BYTES_DE_OBJETO), 0, 0],
        luces: Uint8Array.from({ length: OBJETOS - 1 }, (_, copia) =>
          enEste === 'objeto' && copia === CUAL_LIBERA ? 255 : 0,
        ),
        edicion: enEste === 'objeto' ? 1 : 0,
      },
      aparte: [0, 2.5, 0],
      turno: 0.4,
    },
    {
      ...trozo(slab, { desde: BYTES_DE_SLAB - BYTES_DE_FICHA, hasta: BYTES_DE_SLAB, alto: 1.6 }),
      id: `slab-${slab}-ficha`,
      pieza: `${pieza}/ficha`,
      material: 'papel',
      tono: -0.5,
      luz: enEste === 'ficha' ? 1 : 0,
      aparte: [2.5, 0, 0],
      turno: 0.6,
    },
    // Lo que sobra es siempre el mismo papel. Al repartir los colores se va del final al principio.
    {
      ...trozo(
        slab,
        corrido > 0
          ? { desde: 0, hasta: sobra, alto: 0.15 }
          : { desde: finDeObjetos, hasta: finDeObjetos + sobra, alto: 0.15 },
      ),
      id: `slab-${slab}-sobra`,
      pieza: esCorrido(slab) ? 'slab-corrido/desplazamiento' : 'slab-recto/sobra',
      material: 'papel',
      tono: -0.8,
      aparte: [0, 1.2, 0],
      turno: 0.8,
    },
  ];
}

const SITIO_DE_LA_REGLA = 6.5;
const SITIO_DE_LA_L1 = 10;
const CELDA: V3 = [0.8, 0.5, 0.8];

/** La tarjeta de la caché de objetos, a la izquierda, con un hilo a cada slab de su lista. */
const lista = ({ libera }: Estado): readonly Solido[] => [
  {
    id: 'cache-de-objetos',
    pieza: 'cache-de-objetos',
    forma: 'caja',
    en: [IZQUIERDA - 7, 0, sitioDe(1.5)],
    mide: [6, 0.4, 7],
    material: 'carton',
    luz: libera === 'lista' ? 1 : 0,
    turno: 0,
  },
  ...Array.from({ length: SLABS }, (_, slab): Solido => ({
    id: `hilo-${slab}`,
    pieza: 'cache-de-objetos',
    forma: 'hilo',
    en: [IZQUIERDA - 4, 0.4, sitioDe(slab)],
    hasta: [IZQUIERDA, ALTO_DE_TABLA, sitioDe(slab)],
    radio: 0.06,
    arco: 0.25,
    material: 'papel',
    luz: libera === 'lista' && slab === DE_DONDE_LIBERA ? 1 : 0,
    turno: 0,
  })),
];

const REGLA: Solido = {
  id: 'regla',
  pieza: 'indice',
  forma: 'caja',
  en: [0, 0, SITIO_DE_LA_REGLA],
  // Más larga que la caché, para que el 0 y el 63 quepan enteros encima de su conjunto.
  mide: [CONJUNTOS + 3.6, 0.1, 3.8],
  material: 'papel',
  impresos: [0, 8, 16, 24, 32, 40, 48, 56, 63].map((linea) => ({
    texto: String(linea),
    en: [IZQUIERDA + linea + 0.5, 0] as const,
    cuerpo: 2.7,
    letra: 'codigo' as const,
  })),
  turno: 0,
};

const TAPA_DE_LA_L1: Solido = {
  id: 'l1',
  pieza: 'l1',
  forma: 'caja',
  en: [0, 0, SITIO_DE_LA_L1 + (VIAS - 1) / 2],
  mide: [CONJUNTOS + 1, 0.2, VIAS + 1],
  material: 'silicio',
  tono: -0.4,
  turno: 0,
};

/** Las ocho vías de un conjunto o de varios seguidos. Se encienden las que guardan alguno de los primeros objetos. */
function vias(estado: Estado, desde: number, cuantos: number, pieza: string): Solido {
  const guarda = conjuntosOcupados(estado).find(([conjunto]) => conjunto === desde)?.[1] ?? 0;
  return {
    id: pieza.replace('/', '-'),
    pieza,
    forma: 'caja',
    en: [IZQUIERDA + desde + 0.5, 0.2, SITIO_DE_LA_L1],
    mide: CELDA,
    material: 'silicio',
    copias: {
      cuantas: [cuantos, 1, VIAS],
      paso: [1, 0, 1],
      luces: Uint8Array.from({ length: cuantos * VIAS }, (_, copia) =>
        cuantos === 1 && copia < guarda ? 255 : 0,
      ),
      edicion: estado.leidos * 2 + Number(estado.repartidos),
    },
    aparte: [0, 3, 0],
    turno: 1,
  };
}

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 0, 1], distancia: 96, grados: -22, altura: 46 },
  solidos: [
    ...lista(estado),
    ...Array.from({ length: SLABS }, (_, slab) => solidosDelSlab(slab, estado)).flat(),
    REGLA,
    TAPA_DE_LA_L1,
    vias(estado, 0, 1, 'l1/conjunto-0'),
    vias(estado, 1, 1, 'l1/conjunto-1'),
    vias(estado, 2, CONJUNTOS - 2, 'l1/los-demas'),
  ],
});
