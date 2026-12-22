/**
 * Los dos discos de 64 bloques que recorre el capítulo «Del nombre al byte en el disco».
 *
 * No son discos inventados: son los que fabrica `mke2fs` con los programas de
 * `ejemplos/sistemas-de-archivos/disco-de-64-bloques` y `…/disco-con-enlaces`. Casi todo un disco recién
 * hecho son ceros, así que aquí solo están los tramos que no lo son. La prueba
 * `pruebas/sistemas-de-archivos/discos.prueba.ts` rehace los 262 144 bytes y compara su huella con la del
 * disco de verdad.
 */

export type NombreDeDisco = 'sencillo' | 'con-enlaces';

export const BYTES_DE_UN_BLOQUE = 4096;
export const BLOQUES_DEL_DISCO = 64;
export const BYTES_DEL_DISCO = BYTES_DE_UN_BLOQUE * BLOQUES_DEL_DISCO;

/** Posición del primer byte y los bytes que siguen, en hexadecimal. */
type Tramo = readonly [posicion: number, bytes: string];

const SENCILLO: readonly Tramo[] = [
  [1024, '2000000040000000000000002100000012000000000000000200000002000000008000000080000020'],
  [1073, 'f153650000ffff53ef01000100000000f15365'],
  [1100, '01000000000000000b000000000100000000000002'],
  [1143, '64'],
  [1275, '64010000000c'],
  [1289, 'f15365'],
  [1372, '2000200001'],
  [1608, '06'],
  [4096, '0200000003000000040000002100120003'],
  [8192, 'ffffff7f'],
  [12_288, 'ff3f'],
  [16_393, 'f1536500f1536500f15365'],
  [16_640, 'ed41e8030010000000f1536500f1536500f1536500000000e803040008'],
  [16_680, '06'],
  [16_768, '20'],
  [16_785, 'f15365'],
  [18_944, 'c04100000040000000f1536500f1536500f15365000000000000020020'],
  [18_984, '0700000008000000090000000a'],
  [19_072, '20'],
  [19_089, 'f15365'],
  [19_200, 'ed41e8030010000000f1536500f1536500f1536500000000e803020008'],
  [19_240, '0b'],
  [19_328, '20'],
  [19_345, 'f15365'],
  [19_456, 'a481e8030500000000f1536500f1536500f1536500000000e803010008'],
  [19_496, '0c'],
  [19_584, '20'],
  [19_601, 'f15365'],
  [19_712, 'a481e8034e05010000f1536500f1536500f1536500000000e803010090'],
  [
    19_752,
    '0d0000000e0000000f00000010000000110000001200000013000000140000001500000016000000170000001800000019',
  ],
  [19_840, '20'],
  [19_857, 'f15365'],
  [
    24_576,
    '020000000c0001022e000000020000000c0002022e2e00000b00000014000a026c6f73742b666f756e6400000c000000d40f07026170756e746573',
  ],
  [28_672, '0b0000000c0001022e00000002000000f40f02022e2e'],
  [32_773, '10'],
  [36_869, '10'],
  [40_965, '10'],
  [
    45_056,
    '0c0000000c0001022e000000020000000c0002022e2e00000d000000100008016e6f74612e7478740e000000d80f0b016e756d65726f732e747874',
  ],
  [49_152, '686f6c610a'],
  [102_400, '1a0000001b0000001c0000001d0000001e'],
];

/** Lo que cambia al añadir `ln apuntes/nota.txt apuntes/idea.txt` y `ln -s apuntes/nota.txt hoy`. */
const CON_ENLACES: readonly Tramo[] = [
  [1024, '2000000040000000000000002100000011000000000000000200000002000000008000000080000020'],
  [4096, '0200000003000000040000002100110003'],
  [12_288, 'ff7f'],
  [19_456, 'a481e8030500000000f1536500f1536500f1536500000000e803020008'],
  [19_968, 'ffa1e8031000000000f1536500f1536500f1536500000000e80301'],
  [20_008, '6170756e7465732f6e6f74612e747874'],
  [20_096, '20'],
  [20_113, 'f15365'],
  [
    24_576,
    '020000000c0001022e000000020000000c0002022e2e00000b00000014000a026c6f73742b666f756e6400000c000000100007026170756e746573000f000000c40f0307686f79',
  ],
  [
    45_056,
    '0c0000000c0001022e000000020000000c0002022e2e00000d00000010000801696465612e7478740d000000100008016e6f74612e7478740e000000c80f0b016e756d65726f732e747874',
  ],
];

/** Los mapas de bits marcan como ocupado lo que cae fuera del disco: unos hasta el final de su bloque. */
const LLENO_DE_UNOS = [
  [8200, 12_288],
  [12_292, 16_384],
] as const;

const PRIMER_BLOQUE_DE_NUMEROS = 13;
const BLOQUE_DE_PUNTEROS = 25;

/** Lo que escribe `seq 1 13000`. */
const numeros = Array.from({ length: 13_000 }, (_, indice) => `${indice + 1}\n`).join('');

function montar(...capas: readonly (readonly Tramo[])[]): Uint8Array {
  const disco = new Uint8Array(BYTES_DEL_DISCO);
  for (const [desde, hasta] of LLENO_DE_UNOS) disco.fill(0xff, desde, hasta);
  for (let i = 0; i < numeros.length; i += 1) {
    const bloque = PRIMER_BLOQUE_DE_NUMEROS + Math.floor(i / BYTES_DE_UN_BLOQUE);
    const saltado = bloque < BLOQUE_DE_PUNTEROS ? bloque : bloque + 1;
    disco[saltado * BYTES_DE_UN_BLOQUE + (i % BYTES_DE_UN_BLOQUE)] = numeros.charCodeAt(i);
  }
  for (const [posicion, bytes] of capas.flat()) {
    for (let i = 0; i < bytes.length; i += 2) {
      disco[posicion + i / 2] = Number.parseInt(bytes.slice(i, i + 2), 16);
    }
  }
  return disco;
}

const discos: Readonly<Record<NombreDeDisco, Uint8Array>> = {
  sencillo: montar(SENCILLO),
  'con-enlaces': montar(SENCILLO, CON_ENLACES),
};

/** El byte que hay en esa posición del disco. Fuera del disco, cero. */
export function byteDelDisco(disco: NombreDeDisco, posicion: number): number {
  return discos[disco][posicion] ?? 0;
}

/** Un número de hasta cuatro bytes, con el de menor peso delante. */
export function numeroDelDisco(disco: NombreDeDisco, posicion: number, bytes: number): number {
  let numero = 0;
  for (let i = bytes - 1; i >= 0; i -= 1) numero = numero * 256 + byteDelDisco(disco, posicion + i);
  return numero;
}

/** Los bytes de un tramo leídos como letras ASCII. */
export function textoDelDisco(disco: NombreDeDisco, posicion: number, bytes: number): string {
  return Array.from({ length: bytes }, (_, i) => String.fromCharCode(byteDelDisco(disco, posicion + i))).join(
    '',
  );
}
