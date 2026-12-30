// Una frase corta que lleva a un conflicto.
import type { Gramatica } from './gramatica.ts';
import { haceTabla, type Conflicto, type Tabla } from './tabla.ts';

/** Las fichas más cortas que salen de cada símbolo. */
function masCortas({ reglas }: Gramatica): (s: string) => string[] {
  const cortas = new Map<string, string[]>();
  const nombres = new Set(reglas.map((r) => r.de));
  const de = (s: string) => (nombres.has(s) ? cortas.get(s) : [s]);
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const regla of reglas) {
      const partes = regla.partes.map(de);
      if (partes.includes(undefined)) continue;
      const fichas = partes.flatMap((p) => p ?? []);
      const ya = cortas.get(regla.de);
      if (ya && ya.length <= fichas.length) continue;
      cortas.set(regla.de, fichas);
      cambia = true;
    }
  }
  return (s) => de(s) ?? [];
}

/** El camino más corto del estado 0 a otro, escrito con fichas. */
function camino(tabla: Tabla, hasta: number): string[] {
  const { estados, gramatica } = tabla.automata;
  const caminos = new Map<number, string[]>([[0, []]]);
  for (const [estado, antes] of caminos)
    for (const [simbolo, a] of estados[estado]?.pasos ?? [])
      if (!caminos.has(a)) caminos.set(a, [...antes, simbolo]);
  return (caminos.get(hasta) ?? []).flatMap(masCortas(gramatica));
}

/** Se busca el mismo conflicto en LR(1), donde las fichas que se miran son
 *  las de verdad. Si allí no está, vale el camino de la tabla. */
export function ejemploDe(tabla: Tabla, conflicto: Conflicto): string[] {
  const reduce = ({ ficha, entre }: Conflicto) =>
    ficha + entre.map((a) => (a.clase === 'reduce' ? a.regla.numero : ''));
  const fina = haceTabla(tabla.automata.gramatica, 'lr1');
  const mismo = fina.conflictos.find(
    (c) => reduce(c) === reduce(conflicto),
  );
  return mismo
    ? camino(fina, mismo.estado)
    : camino(tabla, conflicto.estado);
}
