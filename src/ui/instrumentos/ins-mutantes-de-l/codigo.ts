/** La función partida en trozos, con cada mutante en el sitio que cambia. */
import type { Mutante } from '#dominio/instrumentos/ins-mutantes-de-l/mutantes.ts';

export interface Trozo {
  readonly texto: string;
  /** El número del mutante que cambia este trozo, contando desde uno. */
  readonly mutante?: number;
  /** No hay espacio entre él y lo que sigue: «0);». */
  readonly pegado?: boolean;
}

export interface Renglon {
  readonly sangria: number;
  /** Donde cabe todo van seguidos, y donde no, cada uno empieza en su línea. */
  readonly grupos: readonly (readonly Trozo[])[];
}

/** Si un renglón no cabe, se parte delante de un «y» o de un «o», que es donde lo partiría quien lo escribe. */
const PARTE = new Set(['y', 'o']);

export function renglonesDe(fuente: string, mutantes: readonly Mutante[]): readonly Renglon[] {
  let inicio = 0;
  return fuente.split('\n').map((linea): Renglon => {
    const fin = inicio + linea.length;
    const suyos = mutantes.flatMap((uno, lugar) =>
      uno.desde >= inicio && uno.desde < fin ? [{ ...uno, numero: lugar + 1 }] : [],
    );
    let aqui = inicio;
    const grupos: Trozo[][] = [[]];
    const pon = (trozo: Trozo): void => {
      if (trozo.texto !== '') grupos.at(-1)?.push(trozo);
    };
    for (const { desde, habia, numero } of suyos) {
      pon({ texto: fuente.slice(aqui, desde).trim() });
      if (PARTE.has(habia)) grupos.push([]);
      aqui = desde + habia.length;
      const pegado = aqui < fin && fuente[aqui] !== ' ';
      pon({ texto: habia, mutante: numero, ...(pegado && { pegado }) });
    }
    pon({ texto: fuente.slice(aqui, fin).trim() });
    inicio = fin + 1;
    return { sangria: linea.length - linea.trimStart().length, grupos };
  });
}
