/**
 * Campos de bits dentro de palabras de 32 bits, como los reparte la ABI de System V para x86-64: de los bits
 * de menos peso a los de más, y sin partir ninguno entre dos palabras. Aquí todos son `unsigned`.
 */
export const BITS_DE_UNA_PALABRA = 32;

export interface CampoDeclarado {
  /** Vacío en los que no tienen nombre. */
  readonly nombre: string;
  /** Con 0 bits no guarda nada y obliga al siguiente a empezar en otra palabra. */
  readonly ancho: number;
}

export interface CampoPuesto extends CampoDeclarado {
  /** En qué palabra está, contando desde 0. */
  readonly palabra: number;
  /** Su bit de menos peso dentro de ella. */
  readonly desde: number;
}

export function repartir(campos: readonly CampoDeclarado[]): readonly CampoPuesto[] {
  const puestos: CampoPuesto[] = [];
  let bit = 0;
  for (const { nombre, ancho } of campos) {
    const usados = bit % BITS_DE_UNA_PALABRA;
    if (usados > 0 && (ancho === 0 || usados + ancho > BITS_DE_UNA_PALABRA)) {
      bit += BITS_DE_UNA_PALABRA - usados;
    }
    if (nombre !== '') {
      const palabra = Math.floor(bit / BITS_DE_UNA_PALABRA);
      puestos.push({ nombre, ancho, palabra, desde: bit % BITS_DE_UNA_PALABRA });
    }
    bit += ancho;
  }
  return puestos;
}

/** Cuántos valores distintos caben en el campo. */
export const cabenEn = ({ ancho }: Pick<CampoPuesto, 'ancho'>): number => 2 ** ancho;

/** Unos en los bits del campo y ceros en los demás. `>>> 0` quita el signo que pone JavaScript. */
const mascara = (campo: CampoPuesto): number => ((cabenEn(campo) - 1) << campo.desde) >>> 0;

export const leer = (palabra: number, campo: CampoPuesto): number =>
  (palabra & mascara(campo)) >>> campo.desde;

export const vaciar = (palabra: number, campo: CampoPuesto): number => (palabra & ~mascara(campo)) >>> 0;

/** Pone el valor sin mirar qué había: antes hay que vaciar el campo. */
export const colocar = (palabra: number, campo: CampoPuesto, valor: number): number =>
  (palabra | (valor << campo.desde)) >>> 0;

/** Los bytes tal como quedan en la memoria de una máquina que guarda delante el de menos peso. */
export const bytesDe = (palabras: readonly number[]): readonly number[] =>
  palabras.flatMap((palabra) => [0, 8, 16, 24].map((bits) => (palabra >>> bits) & 0xff));

/** Los cuatro bytes de una palabra, tal como se ven al volcar la memoria: `8d 01 00 00`. */
export const enHexadecimal = (palabra: number): string =>
  bytesDe([palabra])
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join(' ');
