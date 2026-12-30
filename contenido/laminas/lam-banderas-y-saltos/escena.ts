/** Lo que se sabe en cada paso, y las medidas y los materiales que comparten todas las partes del dibujo. */
import type { Impreso, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { PROGRAMAS } from './programas.ts';
import type { Programa } from './programas.ts';
import { COLUMNAS, conjuncion, resta, TRAS_XOR } from './saltos.ts';
import type { Bandera, Valores } from './saltos.ts';

export interface Escena {
  readonly estado: Estado;
  readonly programa: Programa;
  /** Lo último que ha calculado la ALU, y cómo han quedado las banderas. */
  readonly resultado: number;
  readonly valores: Valores;
  /** Si el salto del programa se ha dado ya. */
  readonly haSaltado: boolean;
}
export function escenaDe(estado: Estado): Escena {
  const { a, b, rip, deciden, trasXor } = estado;
  const programa: Programa = PROGRAMAS[estado.programa];
  const { resultado, banderas } = programa.cuenta === 'y' ? conjuncion(a, b) : resta(programa.isa, a, b);
  return {
    estado,
    programa,
    resultado: trasXor ? 0 : resultado,
    valores: trasXor ? TRAS_XOR : banderas,
    haSaltado: deciden.length > 0 && rip === programa.destino,
  };
}

/** De quién es un sólido y cómo se aparta con él. */
export type Suyo = Pick<Solido, 'pieza' | 'aparte' | 'turno'>;

/* ---- Medidas, en centímetros de papel. Lo que se calcula baja de atrás hacia delante ---- */

export const Z = {
  dil: -6,
  sil: -4.2,
  alu: -2.2,
  resultado: -0.2,
  banderas: 2.4,
  saltos: [4.55, 6.25],
} as const;
export const PEANA = 0.24;
export const FONDO_DE_FILA = 1.6;
export const TACO = { ancho: 0.86, fondo: 1.06, uno: 0.5, cero: 0.18, cuerpo: 0.9 } as const;
/** La octava columna queda a la izquierda, como al escribir. La casilla de CF, un sitio más allá. */
export const xDeColumna = (columna: number): number => (COLUMNAS - 1) / 2 - columna;
/** Los nombres de los registros van a la izquierda de sus bits, y lo que valen, a la derecha. */
export const NOMBRE = { x: -5.5, borde: -6.8 } as const;
export const VALE = { x: 6.95, ancho: 5.2 } as const;
export const BORDE_DE_LOS_BITS = 4.1;
/** Cada bandera encabeza una columna. */
export const X_DE = { cf: -5.75, of: -3.25, sf: -0.75, zf: 1.75 } as const satisfies Readonly<
  Record<Bandera, number>
>;
export const DE_BANDERA = { ancho: 2.35, paso: 2.5 } as const;
export const TITULO = { x: -8.7, ancho: 3.3 } as const;
/** A la derecha, de atrás hacia delante: el salto de RISC-V, `rip` y el programa. */
export const HOJA = { x: 14.4, ancho: 9, empieza: -2.9, renglon: 1.1 } as const;
export const Z_DE_RIP = -4.15;
export const Z_DE_ARRIBA = -6.05;
export const ALTO_DE_ALU = 1;

/** Cuánto sube cada parte en el despiece. Lo de abajo sube lo mismo, y así ninguna bandera izada tapa lo de detrás. */
export const SUBE = { dil: 3.2, sil: 2.2, alu: 1.6, abajo: 1.2 } as const;
export const abajo = (pieza: string, turno = 0.25): Suyo => ({ pieza, aparte: [0, SUBE.abajo, 0], turno });

/* ---- Letra, papel e hilo ---- */

export const conLetra = (
  texto: string,
  x: number,
  z: number,
  cuerpo: number,
  mas: Partial<Impreso> = {},
): Impreso => ({ texto, en: [x, z], cuerpo, ...mas });
export const DE_CODIGO = { letra: 'codigo' } as const;
/** Lo que ocupa cada letra, en cuerpos. La de interfaz es desigual: esto es lo que sale en un renglón con cifras. */
export const POR_LETRA = { interfaz: 0.4, codigo: 0.52 } as const;
/** El cuerpo de siempre, o uno menor si algún texto no cabe. */
export const queQuepan = (
  textos: readonly string[],
  cuerpo: number,
  ancho: number,
  letra: keyof typeof POR_LETRA,
): number => Math.min(cuerpo, ...textos.map((texto) => ancho / (texto.length * POR_LETRA[letra])));

export const papel = (
  id: string,
  suyo: Suyo,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  impresos: readonly Impreso[],
  mas: Partial<Pick<Solido, 'luz' | 'tono'>> = {},
): Solido => ({
  id,
  ...suyo,
  forma: 'caja',
  en,
  mide: [ancho, 0.12, fondo],
  material: 'papel',
  impresos,
  ...mas,
});
export const hilo = (id: string, suyo: Suyo, en: V3, hasta: V3, luz: number, arco: number): Solido => ({
  id,
  ...suyo,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.07,
  arco,
  material: 'cobre',
  luz,
});
