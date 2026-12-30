/**
 * El árbol de un trozo del programa, recortado a lo que cabe en una hoja. Lo que no cabe se queda plegado en
 * una sola pieza, y al tocarla se convierte en la raíz de otro árbol.
 */
import { rotuloDe, type LugarEnElArbol } from '../arbol.ts';
import { hijosDe } from '../ast.ts';
import { trozoDe } from '../posicion.ts';
import { buscar } from '../tablas.ts';

export interface Pieza {
  readonly nodo: number;
  readonly texto: string;
  /** Si tiene partes que no se ven. */
  readonly plegada: boolean;
  /** Dónde cae su centro, contado en letras desde la izquierda. */
  readonly x: number;
  /** En qué piso está. La raíz, en el 0. */
  readonly piso: number;
  /** Las letras que ocupa a lo ancho con todo lo que cuelga de ella. El de la raíz es el del dibujo entero. */
  readonly ancho: number;
  readonly padre: number | null;
  /** Lo que hace dentro de su padre. */
  readonly papel: string;
}
export interface Medidas {
  /** Las letras que caben a lo ancho. */
  readonly letras: number;
  readonly pisos: number;
}

const LARGO_PLEGADO = 12;
/** Lo que ocupa la pieza más corta, que lleva debajo lo que vale, y el aire que separa una de otra. */
const LA_MAS_CORTA = 5;
const AIRE = 2;
const ocupa = (rotulo: string): number => Math.max(LA_MAS_CORTA, Array.from(rotulo).length) + AIRE;

function plegar(texto: string): string {
  const seguido = texto.replaceAll(/\s+/gu, ' ');
  return seguido.length <= LARGO_PLEGADO ? seguido : `${seguido.slice(0, LARGO_PLEGADO - 1)}…`;
}

/** Los tipos escritos y los nombres de los parámetros no aportan nada aquí: ya se leen en el programa. */
const partesDe = (arbol: ReadonlyMap<number, LugarEnElArbol>, nodo: number): ReturnType<typeof hijosDe> =>
  hijosDe(buscar(arbol, nodo).nodo).filter(({ nodo: hijo }) => !hijo.clase.startsWith('tipo-'));

export function recortarArbol(
  texto: string,
  arbol: ReadonlyMap<number, LugarEnElArbol>,
  raiz: number,
  { letras, pisos }: Medidas,
): readonly Pieza[] {
  const abiertas = new Set<number>();
  const estaPlegada = (nodo: number): boolean => !abiertas.has(nodo) && partesDe(arbol, nodo).length > 0;
  const rotular = (nodo: number): string => {
    const { nodo: suyo } = buscar(arbol, nodo);
    return estaPlegada(nodo) ? plegar(trozoDe(texto, suyo.tramo)) : rotuloDe(suyo);
  };
  const loDeDentro = (nodo: number): number =>
    abiertas.has(nodo) ? partesDe(arbol, nodo).reduce((suma, parte) => suma + medir(parte.nodo.id), 0) : 0;
  const medir = (nodo: number): number => Math.max(ocupa(rotular(nodo)), loDeDentro(nodo));

  // Se abre primero lo que está más arriba, y solo si lo que tiene dentro cabe.
  let piso: readonly number[] = [raiz];
  for (let nivel = 1; nivel < pisos && piso.length > 0; nivel += 1) {
    piso = piso.flatMap((nodo) => {
      const partes = partesDe(arbol, nodo);
      if (partes.length === 0) return [];
      abiertas.add(nodo);
      if (medir(raiz) <= letras) return partes.map((parte) => parte.nodo.id);
      abiertas.delete(nodo);
      return [];
    });
  }

  const colocar = (
    nodo: number,
    desde: number,
    { piso: suPiso, padre, papel }: Pick<Pieza, 'piso' | 'padre' | 'papel'>,
  ): readonly Pieza[] => {
    const ancho = medir(nodo);
    const partes = abiertas.has(nodo) ? partesDe(arbol, nodo) : [];
    // Si lo de dentro es más estrecho que su propio rótulo, va centrado debajo.
    let siguiente = desde + (ancho - loDeDentro(nodo)) / 2;
    const dentro = partes.map((parte) => {
      const suyas = colocar(parte.nodo.id, siguiente, { piso: suPiso + 1, padre: nodo, papel: parte.papel });
      siguiente += medir(parte.nodo.id);
      return suyas;
    });
    const x = partes.length === 0 ? desde + ancho / 2 : (centro(dentro.at(0)) + centro(dentro.at(-1))) / 2;
    const suya = {
      nodo,
      texto: rotular(nodo),
      plegada: estaPlegada(nodo),
      x,
      piso: suPiso,
      ancho,
      padre,
      papel,
    };
    return [suya, ...dentro.flat()];
  };
  return colocar(raiz, 0, { piso: 0, padre: null, papel: 'raíz' });
}

const centro = (piezas: readonly Pieza[] | undefined): number => piezas?.[0]?.x ?? 0;
