/**
 * Azar con semilla y sin estado oculto.
 *
 * Un laboratorio debe poder retroceder, repetirse y compararse consigo mismo. Por eso el generador
 * no guarda nada: cada tirada devuelve el valor y el generador siguiente, y quien simula conserva
 * ese generador dentro de su propio estado.
 *
 * El algoritmo es mulberry32, un generador de 32 bits de estado. Sirve para simular, no para
 * criptografía ni para estadística fina.
 */

export interface Azar {
  readonly estado: number;
}

export interface Tirada<T> {
  readonly valor: T;
  readonly azar: Azar;
}

const DOS_A_LA_32 = 2 ** 32;

export function crearAzar(semilla: number): Azar {
  return { estado: semilla >>> 0 };
}

/** Real en [0, 1). */
export function tirarReal(azar: Azar): Tirada<number> {
  const estado = (azar.estado + 0x6d2b79f5) >>> 0;
  let mezcla = Math.imul(estado ^ (estado >>> 15), 1 | estado);
  mezcla = (mezcla + Math.imul(mezcla ^ (mezcla >>> 7), 61 | mezcla)) ^ mezcla;
  return { valor: ((mezcla ^ (mezcla >>> 14)) >>> 0) / DOS_A_LA_32, azar: { estado } };
}

/** Entero en [minimo, maximo], ambos incluidos. */
export function tirarEntero(azar: Azar, minimo: number, maximo: number): Tirada<number> {
  if (!Number.isInteger(minimo) || !Number.isInteger(maximo) || minimo > maximo) {
    throw new RangeError(`Intervalo de enteros no válido: [${minimo}, ${maximo}]`);
  }
  const { valor, azar: siguiente } = tirarReal(azar);
  return { valor: minimo + Math.floor(valor * (maximo - minimo + 1)), azar: siguiente };
}

/** Un elemento cualquiera de una lista no vacía. */
export function elegir<T>(azar: Azar, opciones: readonly [T, ...T[]]): Tirada<T> {
  const { valor: elegida, azar: siguiente } = tirarEntero(azar, 0, opciones.length - 1);
  return {
    valor: opciones.reduce((previa, opcion, indice) => (indice === elegida ? opcion : previa)),
    azar: siguiente,
  };
}

/** Permutación de Fisher-Yates; no modifica la lista recibida. */
export function barajar<T>(azar: Azar, lista: readonly T[]): Tirada<readonly T[]> {
  const copia = [...lista];
  let actual = azar;
  for (let ultimo = copia.length - 1; ultimo > 0; ultimo -= 1) {
    const { valor: otro, azar: siguiente } = tirarEntero(actual, 0, ultimo);
    actual = siguiente;
    copia.splice(ultimo, 0, ...copia.splice(otro, 1));
  }
  return { valor: copia, azar: actual };
}

// Cambio de prueba: no se fusiona.
