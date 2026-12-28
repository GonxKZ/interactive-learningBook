/** Un muro encima de cada línea: los trozos más pequeños, pegados a su texto, y los que los contienen, apoyados en ellos. */
import type { Ficha, JuicioEscrito } from '#dominio/lenguaje-l/index.ts';

export interface Ladrillo {
  readonly juicio: JuicioEscrito;
  /** Las fichas de su línea que abarca, contadas desde 0. La última no entra. */
  readonly desde: number;
  readonly hasta: number;
  /** Cuántos ladrillos tiene debajo. */
  readonly altura: number;
}
export interface Hilera {
  readonly numero: number;
  readonly texto: string;
  readonly sangria: number;
  readonly fichas: readonly { readonly texto: string; readonly separada: boolean }[];
  readonly ladrillos: readonly Ladrillo[];
  /** Los juicios que empiezan aquí y ocupan varias líneas, de fuera adentro. Van encima, como un techo. */
  readonly techos: readonly JuicioEscrito[];
}

export function levantar(
  texto: string,
  fichas: readonly Ficha[],
  juicios: readonly JuicioEscrito[],
): readonly Hilera[] {
  return texto
    .trimEnd()
    .split('\n')
    .map((linea, i): Hilera => {
      const numero = i + 1;
      const suyas = fichas.filter(({ clase, tramo }) => clase !== 'fin' && tramo.inicio.linea === numero);
      const aqui = juicios.filter(({ tramo }) => tramo.inicio.linea === numero);
      const ladrillos: Ladrillo[] = [];
      // Los de dentro se juzgan antes que el que los contiene.
      for (const juicio of aqui) {
        const { inicio, fin } = juicio.tramo;
        if (fin.linea !== numero) continue;
        const desde = suyas.findIndex(({ tramo }) => tramo.inicio.indice >= inicio.indice);
        const hasta = suyas.findLastIndex(({ tramo }) => tramo.fin.indice <= fin.indice) + 1;
        const debajo = ladrillos.filter((otro) => otro.desde >= desde && otro.hasta <= hasta);
        ladrillos.push({
          juicio,
          desde,
          hasta,
          altura: debajo.length === 0 ? 0 : 1 + Math.max(...debajo.map(({ altura }) => altura)),
        });
      }
      return {
        numero,
        texto: linea,
        sangria: linea.length - linea.trimStart().length,
        fichas: suyas.map(({ lexema, tramo }, k) => ({
          texto: lexema,
          separada: k > 0 && (suyas[k - 1]?.tramo.fin.indice ?? 0) < tramo.inicio.indice,
        })),
        ladrillos,
        techos: aqui.filter(({ tramo }) => tramo.fin.linea !== numero).toReversed(),
      };
    });
}

/** La forma de cada tipo. Los que declara el programa comparten una, y las funciones, otra. */
export type Forma = 'entero' | 'real' | 'texto' | 'bool' | 'funcion' | 'estructura' | 'ninguna';
/** Lo que se escribe cuando no hay un tipo que enseñar. */
const SIN_TIPO: ReadonlySet<string> = new Set(['?', 'bien', 'mal']);
const FORMAS: ReadonlyMap<string, Forma> = new Map([
  ['Ent', 'entero'],
  ['Num', 'real'],
  ['Texto', 'texto'],
  ['Bool', 'bool'],
]);
export const formaDe = (tipo: string): Forma => {
  if (SIN_TIPO.has(tipo)) return 'ninguna';
  return FORMAS.get(tipo) ?? (tipo.startsWith('fn') ? 'funcion' : 'estructura');
};
