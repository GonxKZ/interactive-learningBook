/**
 * Una `struct` de tres miembros, levantada en papel byte a byte, con la siguiente del array detrás.
 *
 * Debajo hay una regla con una casilla por byte. Cada miembro es un taco apoyado en sus casillas, y el relleno, una
 * tira hundida. Al cambiar de declaración, cada taco viaja a su sitio nuevo y se ve qué huecos se cierran.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un byte.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Declaracion = 'como-salio' | 'ordenada' | 'apretada';
export type Miembro = 'a' | 'b' | 'c';

export interface Estado {
  readonly declaracion: Declaracion;
  /** Cuántos miembros se han colocado ya, de 0 a 3, en el orden en que se declaran. */
  readonly puestos: number;
  /** Si detrás va el elemento siguiente del array. */
  readonly enArray: boolean;
  /** Si se levanta el relleno del final, para ver dónde caería el siguiente sin él. */
  readonly sinFinal: boolean;
}

export const REPOSO: Estado = { declaracion: 'como-salio', puestos: 3, enArray: true, sinFinal: false };

/** Lo que cambia respecto al reposo en cada paso de cada recorrido. */
const PASOS: Readonly<Record<string, readonly Partial<Estado>[]>> = {
  'uno-a-uno': [1, 1, 2, 2, 3, 3].map((puestos) => ({ puestos, enArray: false })),
  'el-array': [{}, { sinFinal: true }, {}],
};

export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const cambios = PASOS[recorrido]?.[paso];
  if (cambios === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { ...REPOSO, ...cambios };
}

export interface Tramo {
  /** `null` si es relleno. */
  readonly miembro: Miembro | null;
  readonly desde: number;
  readonly bytes: number;
}

const TAMANOS: Readonly<Record<Miembro, number>> = { a: 1, b: 8, c: 1 };
const TIPOS: Readonly<Record<Miembro, string>> = { a: 'char', b: 'double', c: 'char' };

/** Lo que imprimió `tres.c`. La prueba de la lámina lo compara con su salida. */
export const DISPOSICIONES: Readonly<
  Record<Declaracion, { readonly orden: readonly Tramo[]; readonly bytes: number }>
> = {
  'como-salio': {
    orden: [
      { miembro: 'a', desde: 0, bytes: 1 },
      { miembro: null, desde: 1, bytes: 7 },
      { miembro: 'b', desde: 8, bytes: 8 },
      { miembro: 'c', desde: 16, bytes: 1 },
      { miembro: null, desde: 17, bytes: 7 },
    ],
    bytes: 24,
  },
  ordenada: {
    orden: [
      { miembro: 'b', desde: 0, bytes: 8 },
      { miembro: 'a', desde: 8, bytes: 1 },
      { miembro: 'c', desde: 9, bytes: 1 },
      { miembro: null, desde: 10, bytes: 6 },
    ],
    bytes: 16,
  },
  apretada: {
    orden: [
      { miembro: 'a', desde: 0, bytes: 1 },
      { miembro: 'b', desde: 1, bytes: 8 },
      { miembro: 'c', desde: 9, bytes: 1 },
    ],
    bytes: 10,
  },
};

/** Los múltiplos de 8 a los que llega el dibujo: ahí puede empezar un `double`. */
const MULTIPLOS = [0, 8, 16, 24] as const;
/** Los 24 bytes de la más larga y tres más: cabe entera la `a` de la que va detrás en un array. */
const LARGO = 27;
const ORIGEN = -LARGO / 2;
const FONDO = 6;
const ALTO_DE_REGLA = 0.3;
const RENDIJA = 0.08;

const centroDe = (desde: number, bytes: number): number => ORIGEN + desde + bytes / 2;

const REGLA: readonly Solido[] = [
  {
    id: 'regla',
    pieza: 'regla',
    forma: 'caja',
    en: [centroDe(0, LARGO), 0, 0],
    mide: [LARGO, ALTO_DE_REGLA, FONDO + 2.4],
    material: 'carton',
    turno: 0,
  },
  ...MULTIPLOS.map((byte): Solido => ({
    id: `marca-${String(byte)}`,
    pieza: 'regla/multiplos',
    forma: 'caja',
    en: [ORIGEN + byte, ALTO_DE_REGLA, FONDO / 2 + 0.7],
    mide: [0.14, 1, 1],
    material: 'papel',
    tono: -0.6,
    aparte: [0, 0, 1.6],
    turno: 0.1,
  })),
  ...MULTIPLOS.map((byte): Solido => ({
    id: `numero-${String(byte)}`,
    pieza: 'regla/multiplos',
    forma: 'caja',
    en: [ORIGEN + byte + 1.2, ALTO_DE_REGLA, FONDO / 2 + 0.6],
    mide: [2, 0.06, 1.2],
    material: 'papel',
    tono: 0.3,
    impresos: [{ texto: String(byte), en: [0, 0], cuerpo: 1.1, letra: 'codigo' }],
    aparte: [0, 0, 1.6],
    turno: 0.1,
  })),
];

const ALTO: Readonly<Record<Miembro, number>> = { a: 1.6, b: 2.4, c: 1.6 };
const TONO: Readonly<Record<Miembro, number>> = { a: 0.35, b: 0, c: -0.35 };

function taco(
  miembro: Miembro,
  { desde, puesto, lugar, espera }: { desde: number; puesto: boolean; lugar: number; espera: number },
): Solido {
  const bytes = TAMANOS[miembro];
  const alto = ALTO[miembro];
  const enSuSitio: V3 = [centroDe(desde, bytes), ALTO_DE_REGLA, 0];
  // Los que esperan turno están delante de la regla, a la izquierda y en fila.
  const esperando: V3 = [centroDe(espera, bytes), 0, FONDO + 4];
  return {
    id: `miembro-${miembro}`,
    pieza: `struct/${miembro}`,
    forma: 'caja',
    en: puesto ? enSuSitio : esperando,
    mide: [bytes - RENDIJA, alto, FONDO - 0.6],
    material: 'papel',
    tono: TONO[miembro],
    luz: puesto ? 0.5 : 0,
    impresos: [
      { texto: miembro, en: [0, -0.7], cuerpo: bytes === 1 ? 1.3 : 1.8, letra: 'codigo' },
      ...(bytes === 1
        ? []
        : [{ texto: TIPOS[miembro], en: [0, 1.1] as const, cuerpo: 1.3, letra: 'codigo' as const }]),
    ],
    aparte: [0, 2.4 + 0.8 * lugar, 0],
    turno: 0.3 + 0.15 * lugar,
  };
}

/** El relleno se ve hundido: una tira fina con una casilla por byte vacío. */
function hueco(id: string, pieza: string, { desde, bytes }: Tramo, alza: number): Solido {
  return {
    id,
    pieza,
    forma: 'caja',
    en: [ORIGEN + desde + 0.5, ALTO_DE_REGLA + alza, 0],
    mide: [1 - 4 * RENDIJA, 0.08, FONDO - 1],
    material: 'papel',
    tono: -0.75,
    copias: { cuantas: [bytes, 1, 1], paso: [1, 0, 0] },
    aparte: [0, 1.2, 0],
    turno: 0.8,
  };
}

function siguiente(orden: readonly Tramo[], bytes: number): readonly Solido[] {
  return orden.flatMap(({ miembro, desde, bytes: suyos }): readonly Solido[] => {
    const primero = bytes + desde;
    const caben = Math.min(suyos, LARGO - primero);
    if (miembro === null || caben <= 0) return [];
    return [
      {
        id: `siguiente-${miembro}`,
        pieza: 'siguiente',
        forma: 'caja',
        en: [centroDe(primero, caben), ALTO_DE_REGLA, 0],
        mide: [caben - RENDIJA, 0.5, FONDO - 0.6],
        material: 'papel',
        tono: TONO[miembro],
        impresos: [{ texto: miembro, en: [0, 0], cuerpo: 1.3, letra: 'codigo' }],
        aparte: [1, 0, 0],
        turno: 0.9,
      },
    ];
  });
}

export function montaje({ declaracion, puestos, enArray, sinFinal }: Estado): Montaje {
  const disposicion = DISPOSICIONES[declaracion];
  const enOrden = disposicion.orden.flatMap(({ miembro, desde }) =>
    miembro === null ? [] : [{ miembro, desde }],
  );
  const terminada = puestos >= enOrden.length;
  const sinRelleno = Math.max(...enOrden.map(({ miembro, desde }) => desde + TAMANOS[miembro]));
  // Un hueco aparece cuando se coloca el miembro que lo provoca; el del final, cuando ya están todos.
  const llega = enOrden[puestos - 1]?.desde ?? 0;
  const huecos = disposicion.orden.filter(
    ({ miembro, desde }) => miembro === null && (terminada || desde < llega),
  );
  return {
    metros: 0.01,
    pose: { mira: [-1, 1, 4.7], distancia: 48, grados: -12, altura: 44 },
    solidos: [
      ...REGLA,
      ...enOrden.map(({ miembro, desde }, lugar) =>
        taco(miembro, {
          desde,
          lugar,
          puesto: lugar < puestos,
          espera: enOrden.slice(0, lugar).reduce((ocupado, otro) => ocupado + TAMANOS[otro.miembro] + 2, 2),
        }),
      ),
      ...huecos.map((tramo) => {
        const cual = tramo.desde + tramo.bytes === disposicion.bytes ? 'final' : 'entre-medias';
        const alza = sinFinal && cual === 'final' ? 3 : 0;
        return hueco(`relleno-${cual}`, `struct/relleno-${cual}`, tramo, alza);
      }),
      ...(terminada && enArray
        ? siguiente(disposicion.orden, sinFinal ? sinRelleno : disposicion.bytes)
        : []),
    ],
  };
}
