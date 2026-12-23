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
  /** Entre 0 y 1, el centro de la pieza de izquierda a derecha. */
  readonly x: number;
  /** En qué piso está. La raíz, en el 0. */
  readonly piso: number;
  /** Lo que ocupa a lo ancho, como parte del total. */
  readonly ancho: number;
  readonly padre: number | null;
  /** Lo que hace dentro de su padre. */
  readonly papel: string;
}
export interface Medidas {
  readonly hojas: number;
  readonly pisos: number;
}

const LARGO_PLEGADO = 12;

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
  { hojas, pisos }: Medidas,
): readonly Pieza[] {
  // Se abre primero lo que está más arriba, y solo si lo que tiene dentro cabe.
  const abiertas = new Set<number>();
  let cuantas = 1;
  let piso: readonly number[] = [raiz];
  for (let nivel = 1; nivel < pisos && piso.length > 0; nivel += 1) {
    const siguiente: number[] = [];
    for (const nodo of piso) {
      const partes = partesDe(arbol, nodo);
      if (partes.length === 0 || cuantas - 1 + partes.length > hojas) continue;
      abiertas.add(nodo);
      cuantas += partes.length - 1;
      siguiente.push(...partes.map((parte) => parte.nodo.id));
    }
    piso = siguiente;
  }

  const piezas: Pieza[] = [];
  let columna = 0;
  const colocar = (nodo: number, suPiso: number, padre: number | null, papel: string): Pieza => {
    const partes = partesDe(arbol, nodo);
    const abierta = abiertas.has(nodo);
    const lugar = piezas.length;
    const plegada = partes.length > 0 && !abierta;
    const { nodo: suyo } = buscar(arbol, nodo);
    const rotulo = plegada ? plegar(trozoDe(texto, suyo.tramo)) : rotuloDe(suyo);
    const base = { nodo, texto: rotulo, plegada, piso: suPiso, padre, papel };
    // Se reserva el sitio en la lista antes de colocar sus partes, para que vaya delante de ellas.
    piezas.push({ ...base, x: 0, ancho: 0 });
    let puesta: Pieza;
    if (abierta) {
      const hijas = partes.map((parte) => colocar(parte.nodo.id, suPiso + 1, nodo, parte.papel));
      const [primera, ultima] = [hijas[0], hijas.at(-1)];
      const x = ((primera?.x ?? 0) + (ultima?.x ?? 0)) / 2;
      puesta = { ...base, x, ancho: hijas.reduce((suma, { ancho }) => suma + ancho, 0) };
    } else {
      puesta = { ...base, x: (columna + 0.5) / cuantas, ancho: 1 / cuantas };
      columna += 1;
    }
    piezas[lugar] = puesta;
    return puesta;
  };
  colocar(raiz, 0, null, 'raíz');
  return piezas;
}
