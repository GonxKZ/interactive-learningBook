/**
 * Un array de diez enteros en una tira de cartón, a escala de bytes: cada byte ocupa lo mismo en todo el dibujo.
 *
 * En la mesa solo hay dos cosas que ocupan memoria, el array y el parámetro `v`, que es una caja con sus ocho
 * bytes y un hilo que nunca se suelta. Las expresiones son fichas de papel en un atril. Al coger una le sale un
 * hilo hasta el byte que calcula, y delante del array una cinta se estira hasta cubrir lo que señala: cuatro bytes
 * con `a` y cuarenta con `&a`. El segundo elemento se levanta y enseña sus cuatro bytes.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const INT = 4;
const CUANTOS = 10;
const ARRAY = CUANTOS * INT;
const PUNTERO = 8;

interface Expresion {
  readonly id: string;
  readonly codigo: string;
  /** El byte al que lleva; `null` si lo que da no es una dirección. */
  readonly byte: number | null;
  /** Cuántos bytes abarca lo que señala o lo que mide. */
  readonly abarca: number;
}

export const EXPRESIONES = [
  { id: 'a', codigo: 'a', byte: 0, abarca: INT },
  { id: 'direccion-del-primero', codigo: '&a[0]', byte: 0, abarca: INT },
  { id: 'a-mas-uno', codigo: 'a + 1', byte: INT, abarca: INT },
  { id: 'direccion-del-array', codigo: '&a', byte: 0, abarca: ARRAY },
  { id: 'direccion-del-array-mas-uno', codigo: '&a + 1', byte: ARRAY, abarca: ARRAY },
  { id: 'tamano', codigo: 'sizeof a', byte: null, abarca: ARRAY },
] as const satisfies readonly Expresion[];

/** Una expresión, la variable `v`, o lo que se alcanza desde ella con `v[0]`. */
export type Mirada = (typeof EXPRESIONES)[number]['id'] | 'parametro' | 'desde-el-parametro';

export interface Estado {
  /** Lo que se mira. Si es una expresión, su ficha está cogida. */
  readonly mirada: Mirada | null;
  /** Si el segundo elemento está levantado y se ven sus bytes. */
  readonly bytes: boolean;
}

export const REPOSO: Estado = { mirada: null, bytes: false };

/** Los bytes del array que quedan bajo la cinta. `&a + 1` señala otro array entero, y ahí ya no hay ninguno. */
export function cubiertos(mirada: Mirada | null): { readonly desde: number; readonly hasta: number } {
  // En `v` hay una dirección y nada más: ni cuántos enteros hay ni cuánto ocupan.
  if (mirada === null || mirada === 'parametro') return { desde: 0, hasta: 0 };
  const { byte, abarca } = EXPRESIONES.find(({ id }) => id === mirada) ?? { byte: 0, abarca: INT };
  const desde = byte ?? 0;
  return { desde, hasta: Math.max(desde, Math.min(desde + abarca, ARRAY)) };
}

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

export const BYTE = 0.4;
const MESA = 0.3;
const TARJETA = { alto: 0.14, fondo: 1.2 } as const;
const ATRIL = { z: -4.4, ancho: 17, paso: 2.8 } as const;
const FICHA = { ancho: 2.6, fondo: 1, inclinada: 58, alto: 0.55 } as const;
/** Debajo del principio del array, para que el hilo de `v` baje casi recto y no cruce los bytes que salen. */
const FUNCION: V3 = [-7, 0, 4.6];
/** Primero salen las fichas, que no sujetan nada, y al final los bytes, que están debajo de todo. */
const TURNOS = { fichas: 0, parametro: 0.2, final: 0.35, elementos: 0.5, bytes: 0.8 } as const;

/** Dónde queda el principio de un byte. */
export const xDe = (byte: number): number => (byte - ARRAY / 2) * BYTE;

const LUGARES = Array.from({ length: CUANTOS }, (_, i) => i);

const FIJOS: readonly Solido[] = [
  {
    id: 'tira',
    pieza: 'array',
    forma: 'caja',
    en: [0, 0, 0.32],
    mide: [ARRAY * BYTE + 0.3, MESA, 2.44],
    material: 'carton',
    impresos: LUGARES.map((i) => ({
      texto: String(INT * i),
      // Empieza un poco después que su byte, tenga una cifra o dos: por ahí baja el hilo de `v`.
      en: [xDe(INT * i) + 0.22 + String(INT * i).length * 0.19, 0.78],
      cuerpo: 0.64,
      letra: 'codigo',
    })),
  },
  {
    id: 'final',
    pieza: 'uno-mas-alla',
    forma: 'hoja',
    // Su lado izquierdo queda metido en el cartón, y el hueco empieza donde acaba el array.
    en: [xDe(ARRAY + INT / 2) + 0.15, 0, 0],
    grosor: 0.03,
    material: 'papel',
    tono: -0.3,
    aparte: [1.6, 0, 0],
    turno: TURNOS.final,
    // Un marco sin nada dentro: aquí se puede estar, pero no hay ningún entero.
    hoja: {
      contorno: [
        [-1.1, -0.9],
        [0.8, -0.9],
        [0.8, 1.54],
        [-1.1, 1.54],
      ],
      huecos: [
        [
          [-1, -0.8],
          [0.7, -0.8],
          [0.7, 0.5],
          [-1, 0.5],
        ],
      ],
      impresos: [{ texto: String(ARRAY), en: [-0.1, 1.1], cuerpo: 0.6, letra: 'codigo' }],
    },
  },
  {
    id: 'atril',
    pieza: 'expresiones',
    forma: 'caja',
    en: [0, 0, ATRIL.z],
    mide: [ATRIL.ancho, 0.1, 1.3],
    material: 'papel',
    tono: -0.2,
  },
  {
    id: 'funcion',
    pieza: 'parametro',
    forma: 'caja',
    en: FUNCION,
    mide: [5.4, 0.05, 2.6],
    material: 'papel',
    tono: -0.2,
    // La caja se queda donde está, con su hilo, y de debajo sale la hoja de la función.
    aparte: [0, 0, 1.3],
    turno: TURNOS.parametro,
    impresos: [{ texto: 'int suma(int v[])', en: [0, 0.95], cuerpo: 0.4, letra: 'codigo' }],
  },
];

/** La variable `v`. Sus ocho bytes se encienden al copiar en ellos la dirección. */
const cajaDelParametro = ({ mirada }: Estado): Solido => ({
  id: 'caja-de-v',
  pieza: 'parametro',
  forma: 'caja',
  en: [FUNCION[0], 0.05, FUNCION[2] - 0.25],
  mide: [PUNTERO * BYTE, MESA, 1.3],
  material: 'carton',
  luz: mirada === 'parametro' ? 1 : 0,
  impresos: [{ texto: 'v', en: [0, 0], cuerpo: 0.6, letra: 'codigo' }],
});

/** La tarjeta de un entero. Se enciende lo que señala la expresión que el lector tiene en la mano. */
function elemento(i: number, { mirada, bytes }: Estado): Solido {
  const { desde, hasta } = cubiertos(mirada);
  const levantada = i === 1 && bytes;
  return {
    id: `elemento-${i}`,
    pieza: `array/elemento-${i}`,
    forma: 'caja',
    en: [xDe(INT * i + INT / 2), MESA + (levantada ? 1.9 : 0), 0],
    mide: [INT * BYTE - 0.1, TARJETA.alto, TARJETA.fondo],
    material: 'papel',
    tono: 0.2,
    luz: INT * i >= desde && INT * i < hasta ? 1 : 0.1,
    aparte: [0, 1.4, 0],
    turno: TURNOS.elementos,
    impresos: [{ texto: String(10 + i), en: [0, 0], cuerpo: 0.55, letra: 'codigo' }],
  };
}

/** El 11 en memoria, con el byte que menos pesa delante. Está metido en la tira y sube cuando se levanta su tarjeta. */
const bytesDelSegundo = ({ bytes }: Estado): readonly Solido[] =>
  ['0b', '00', '00', '00'].map((texto, i) => ({
    id: `byte-${i}`,
    pieza: `array/elemento-1/byte-${i}`,
    forma: 'caja',
    en: [xDe(INT + i + 0.5), bytes ? MESA : 0.03, 0],
    mide: [BYTE - 0.05, 0.1, TARJETA.fondo],
    material: 'papel',
    luz: 0.4,
    aparte: [(i - 1.5) * 0.12, 0.4, 2.3],
    turno: TURNOS.bytes,
    impresos: [{ texto, en: [0, 0], cuerpo: 0.25, letra: 'codigo' }],
  }));

/** Un hilo recogido en su pie, o tendido hasta quien guarda o calcula la dirección. */
const hilo = (id: string, pieza: string, pie: V3, mano: V3, tendido: boolean, luz = 1, arco = 0): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en: pie,
  hasta: tendido ? mano : [pie[0], pie[1] + 0.01, pie[2]],
  radio: tendido ? 0.035 : 0.001,
  arco: tendido ? arco : 0,
  material: 'papel',
  luz: tendido ? luz : 0,
});

function ficha({ id, codigo, byte }: Expresion, lugar: number, { mirada }: Estado): readonly Solido[] {
  const cogida = mirada === id;
  const x = (lugar - (EXPRESIONES.length - 1) / 2) * ATRIL.paso;
  const [y, z] = cogida ? [1.8, ATRIL.z + 0.9] : [FICHA.alto, ATRIL.z];
  const pieza = `expresiones/${id}`;
  const papel: Solido = {
    id: `ficha-${id}`,
    pieza,
    forma: 'caja',
    en: [x, y, z],
    mide: [FICHA.ancho, 0.05, FICHA.fondo],
    giro: [FICHA.inclinada, 0, 0],
    material: 'papel',
    tono: 0.3,
    // La que se coge se enciende. El hilo alumbra a las de al lado, y sin esto parecerían escogidas ellas.
    luz: cogida ? 1 : 0,
    // La cogida no se aparta, que su hilo se quedaría sin llegar a ella.
    aparte: cogida ? [0, 0, 0] : [0, 1.2, -1.2],
    turno: TURNOS.fichas,
    impresos: [{ texto: codigo, en: [0, 0], cuerpo: 0.45, letra: 'codigo' }],
  };
  if (byte === null) return [papel];
  const dentro = byte < ARRAY;
  const pie: V3 = [
    xDe(byte) + (dentro ? 0.08 : 0.85),
    dentro ? MESA + TARJETA.alto : 0.03,
    dentro ? -TARJETA.fondo / 2 : -0.5,
  ];
  // El hilo sale del canto de abajo, para no tachar lo que pone en la ficha.
  // El que va más allá del final acaba en medio del hueco. Pegado al cartón, su canto lo taparía.
  const mano: V3 = [x, y - 0.42, z + 0.27];
  return [papel, hilo(`hilo-${id}`, pieza, pie, mano, cogida, 0.35, dentro ? 0 : 0.15)];
}

/** Lo que abarca aquello a lo que se apunta, estirado delante del array. */
function cinta({ mirada }: Estado): Solido {
  const { desde, hasta } = cubiertos(mirada);
  const bytes = hasta - desde;
  const texto = bytes === INT ? '4' : `${bytes} bytes`;
  return {
    id: 'cinta',
    forma: 'caja',
    // Sin nada que medir, se queda guardada dentro del cartón.
    en: bytes === 0 ? [0, 0.1, 0] : [xDe((desde + hasta) / 2), 0, 1.92],
    mide: [Math.max(bytes * BYTE - 0.1, 0.02), 0.1, 0.55],
    material: 'papel',
    luz: bytes === 0 ? 0 : 0.8,
    impresos: bytes === 0 ? [] : [{ texto, en: [0, 0], cuerpo: 0.34, letra: 'codigo' }],
  };
}

/** `v` está guardado, así que su hilo no se recoge nunca. Sale de la izquierda de la caja para no tachar el 0. */
const hiloDelParametro = ({ mirada }: Estado): Solido => ({
  ...hilo(
    'hilo-v',
    'parametro',
    [xDe(0) + 0.08, MESA + TARJETA.alto, TARJETA.fondo / 2],
    [FUNCION[0] - 1.25, 0.05 + MESA, FUNCION[2] - 0.6],
    true,
  ),
  luz: mirada === 'parametro' || mirada === 'desde-el-parametro' ? 1 : 0.3,
});

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: { mira: [-1, 0.6, 2.75], distancia: 31.2, grados: -14, altura: 44 },
  solidos: [
    ...FIJOS,
    ...LUGARES.map((i) => elemento(i, estado)),
    ...bytesDelSegundo(estado),
    ...EXPRESIONES.flatMap((una, lugar) => ficha(una, lugar, estado)),
    cajaDelParametro(estado),
    hiloDelParametro(estado),
    cinta(estado),
  ],
});

const mirando = (mirada: Mirada): Estado => ({ mirada, bytes: false });

const PASOS = {
  'del-array-a-la-funcion': [
    REPOSO,
    mirando('tamano'),
    mirando('a'),
    mirando('parametro'),
    mirando('desde-el-parametro'),
  ],
  'un-mismo-byte-dos-pasos': [
    mirando('a'),
    mirando('direccion-del-array'),
    mirando('a-mas-uno'),
    mirando('direccion-del-array-mas-uno'),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
