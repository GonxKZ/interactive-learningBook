/** `casa.glb` byte a byte, como lo escribe `ejemplos/dibujar-menos/glb/crear.py`. */

const enBytes = (hexadecimal: string): readonly number[] =>
  hexadecimal.split(' ').map((byte) => Number.parseInt(byte, 16));

/** `glTF`, la versión 2 y los 696 bytes que mide todo. */
export const CABECERA = enBytes('67 6c 54 46 02 00 00 00 b8 02 00 00');
/** Lo que mide cada trozo y de qué tipo es. */
export const MARCO_DEL_JSON = enBytes('24 02 00 00 4a 53 4f 4e');
export const MARCO_DEL_BINARIO = enBytes('78 00 00 00 42 49 4e 00');
/** Nueve índices de dos bytes, dos ceros para llegar al 20, y cinco vértices de cinco números. */
export const BINARIO = enBytes(
  '00 00 01 00 02 00 00 00 02 00 04 00 04 00 02 00 03 00 00 00 ' +
    '00 00 80 bf 00 00 00 00 00 00 00 00 00 00 00 00 00 00 80 3f ' +
    '00 00 80 3f 00 00 00 00 00 00 00 00 00 00 80 3f 00 00 80 3f ' +
    '00 00 80 3f 00 00 80 3f 00 00 00 00 00 00 80 3f cd cc cc 3e ' +
    '00 00 80 3e 00 00 e0 3f 00 00 00 00 00 00 20 3f 00 00 00 00 ' +
    '00 00 80 bf 00 00 80 3f 00 00 00 00 00 00 00 00 cd cc cc 3e',
);

/** Lo que ocupan los nueve índices. Con el relleno llegan a 20, que es también lo que mide un vértice. */
export const INDICES = 18;
export const PASO = 20;

/** Un trozo del texto. En los de una lista que hay que leer, `clave` es lo que dice por dónde seguir. */
export interface Tira {
  readonly texto: string;
  readonly de: 'json' | 'json/primitiva' | 'json/lista' | 'json/tramo';
  readonly clave: boolean;
}
const de =
  (cual: Tira['de'], clave = false) =>
  (texto: string): Tira => ({ texto, de: cual, clave });
const [resto, primitiva, lista, tramo] = [
  de('json'),
  de('json/primitiva'),
  de('json/lista'),
  de('json/tramo'),
];

/**
 * El texto entero, que en el archivo va seguido. Aquí está cortado en renglones: los de las tres listas que llevan hasta
 * el vértice, cortos para que se lean, y los demás, como caigan.
 */
export const RENGLONES: readonly (readonly Tira[])[] = [
  [resto('{"asset":{"version":"2.0"},')],
  [primitiva('"meshes":[{"primitives":[')],
  [primitiva('{"indices":0,"attributes":{')],
  [de('json/primitiva', true)('"POSITION":1,')],
  [primitiva('"TEXCOORD_0":2}}]}],')],
  [resto('"accessors":[{"bufferView":0,"componentType":5123,')],
  [resto('"count":9,"type":"SCALAR"},')],
  [de('json/lista', true)('{"bufferView":1,')],
  [de('json/lista', true)('"byteOffset":0,')],
  [de('json/lista', true)('"componentType":5126,')],
  [lista('"count":5,'), de('json/lista', true)('"type":"VEC3",')],
  [lista('"min":[-1,0,0],')],
  [lista('"max":[1,1.75,0]},')],
  [resto('{"bufferView":1,"byteOffset":12,"componentType":5126,')],
  [resto('"count":5,"type":"VEC2"}],')],
  [resto('"bufferViews":[{"buffer":0,"byteLength":18,')],
  [resto('"target":34963},')],
  [tramo('{"buffer":0,'), de('json/tramo', true)('"byteOffset":20,')],
  [tramo('"byteLength":100,')],
  [de('json/tramo', true)('"byteStride":20,')],
  [tramo('"target":34962}],')],
  // Los tres espacios del final son de relleno: el trozo mide un múltiplo de 4.
  [resto('"buffers":[{"byteLength":120}]}   ')],
];
export const TEXTO = RENGLONES.flatMap((uno) => uno.map(({ texto }) => texto)).join('');

const vista = new DataView(Uint8Array.from(BINARIO).buffer);
const real = (byte: number): number => vista.getFloat32(byte, true);

export interface Vertice {
  readonly x: number;
  readonly y: number;
}
/** Los cinco vértices, leídos donde dice el texto. */
export const VERTICES: readonly Vertice[] = [0, 1, 2, 3, 4].map((cual) => {
  const byte = PASO + cual * PASO;
  return { x: real(byte), y: real(byte + 4) };
});
/** Los tres triángulos, por el número de sus vértices. */
export const TRIANGULOS: readonly (readonly number[])[] = [0, 1, 2].map((cual) =>
  [0, 1, 2].map((esquina) => vista.getUint16((cual * 3 + esquina) * 2, true)),
);
/** El vértice de arriba. */
export const EL_DE_ARRIBA = 3;
