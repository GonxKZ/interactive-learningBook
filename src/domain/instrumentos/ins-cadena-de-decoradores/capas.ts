/**
 * Las capas de los dos ejemplos de `capas/`: las que miran o cambian un byte y siguen, y las dos de Python, comprimir y
 * cifrar. Cada una recibe unos bytes, hace lo suyo y dice qué le pasa a la siguiente.
 */
export const CAPAS = ['comprime', 'cifra', 'clave', 'suma', 'cuenta'] as const;
export type Clase = (typeof CAPAS)[number];

export interface Capa {
  readonly clase: Clase;
  /** Lo que recuerda entre una llamada y otra. Según la clase es una suma, una cuenta o por dónde va la clave. */
  readonly lleva: number;
  /** Los iguales que lleva seguidos la que comprime, todavía sin mandar. */
  readonly seguidos: { readonly byte: number; readonly cuantos: number } | null;
}

export const capaNueva = (clase: Clase): Capa => ({ clase, lleva: 0, seguidos: null });

const BITS = 0x5a;
const UN_BYTE = 256;

/** Bytes que parecen al azar y que salen siempre iguales, como los de `clave()` en `orden.py`. */
export function deLaClave(lugar: number): number {
  // Un generador congruencial. Se queda con los bits altos, que son los que mejor se mezclan.
  let estado = 7919;
  for (let i = 0; i <= lugar; i += 1) estado = (estado * 1_103_515_245 + 12_345) % 2_147_483_648;
  return Math.floor(estado / 8_388_608) % UN_BYTE;
}

/** Los que van seguidos se mandan como dos bytes: cuántos son y cuál. */
function comprimir(capa: Capa, datos: readonly number[]): Hecho {
  const pasa: number[] = [];
  let { seguidos } = capa;
  for (const byte of datos) {
    if (seguidos?.byte === byte) seguidos = { byte, cuantos: seguidos.cuantos + 1 };
    else {
      if (seguidos !== null) pasa.push(seguidos.cuantos, seguidos.byte);
      seguidos = { byte, cuantos: 1 };
    }
  }
  return { capa: { ...capa, seguidos }, pasa };
}

interface Hecho {
  readonly capa: Capa;
  /** Lo que le da a la siguiente. */
  readonly pasa: readonly number[];
}

/** Lo que hace una capa con lo que le llega. */
export function pasarPor(capa: Capa, datos: readonly number[]): Hecho {
  const { lleva } = capa;
  switch (capa.clase) {
    case 'comprime':
      return comprimir(capa, datos);
    case 'cifra':
      return {
        capa: { ...capa, lleva: lleva + datos.length },
        pasa: datos.map((byte, i) => byte ^ deLaClave(lleva + i)),
      };
    case 'clave':
      return { capa, pasa: datos.map((byte) => byte ^ BITS) };
    case 'suma':
      // En C++ es un `uint32_t`, que da la vuelta al pasarse.
      return {
        capa: { ...capa, lleva: datos.reduce((suma, byte) => (Math.imul(suma, 31) + byte) >>> 0, lleva) },
        pasa: datos,
      };
    case 'cuenta':
      return { capa: { ...capa, lleva: lleva + datos.length }, pasa: datos };
  }
}

/** Lo que suelta al cerrar. Solo guardaba algo la que comprime. */
export function alCerrar(capa: Capa): Hecho {
  const { seguidos } = capa;
  return seguidos === null
    ? { capa, pasa: [] }
    : { capa: { ...capa, seguidos: null }, pasa: [seguidos.cuantos, seguidos.byte] };
}

/**
 * Si lo que sale de la última de esas capas va de dos en dos, cuántos y cuál, como lo suelta la que comprime. Las que no
 * cambian nada lo dejan como llega.
 */
export const vaPorParejas = (clases: readonly Clase[]): boolean =>
  clases.findLast((clase) => clase !== 'suma' && clase !== 'cuenta') === 'comprime';

/** Instrucciones por byte, medidas con valgrind en `instrucciones.sh`. De las de Python no hay medida. */
export const INSTRUCCIONES: Readonly<Partial<Record<Clase, number>>> = { clave: 6, suma: 11, cuenta: 6 };
/** Las del bucle y las de escribir en la memoria, sin ninguna capa. */
export const SIN_CAPAS = 13;

/** Deshace lo que hicieron las capas, la última primero. Sirve para comprobar que no se ha perdido nada. */
export function deshacer(clases: readonly Clase[], datos: readonly number[]): readonly number[] {
  return clases.reduceRight<readonly number[]>((actuales, clase) => {
    switch (clase) {
      case 'comprime':
        return actuales.flatMap((cuantos, i) =>
          i % 2 === 0 ? Array.from({ length: cuantos }, () => actuales[i + 1] ?? 0) : [],
        );
      case 'cifra':
        return actuales.map((byte, i) => byte ^ deLaClave(i));
      case 'clave':
        return actuales.map((byte) => byte ^ BITS);
      case 'suma':
      case 'cuenta':
        return actuales;
    }
  }, datos);
}
