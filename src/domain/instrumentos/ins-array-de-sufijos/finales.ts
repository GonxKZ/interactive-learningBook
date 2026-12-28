/** Los finales de un texto, en orden alfabético, y la comparación de un patrón con uno de ellos. */
export const arrayDeSufijos = (texto: string): readonly number[] =>
  Array.from(texto, (_, sitio) => sitio).toSorted((uno, otro) =>
    texto.slice(uno) < texto.slice(otro) ? -1 : 1,
  );

/** Un final va antes que el patrón, empieza por él o va después. */
export type Orden = 'antes' | 'empieza' | 'despues';

export interface Comparacion {
  readonly orden: Orden;
  /** Las letras que se han mirado, contando la que decide. */
  readonly letras: number;
}

/** Letra a letra desde el principio, hasta que una sea distinta o se acabe alguno de los dos. */
export function comparar(final: string, patron: string): Comparacion {
  for (let lugar = 0; lugar < patron.length; lugar++) {
    const [suya, laOtra] = [final.charAt(lugar), patron.charAt(lugar)];
    if (suya === laOtra) continue;
    // Un final que se acaba antes que el patrón va delante, y para saberlo no hace falta mirar otra letra.
    return { orden: suya < laOtra ? 'antes' : 'despues', letras: suya === '' ? lugar : lugar + 1 };
  }
  return { orden: 'empieza', letras: patron.length };
}
