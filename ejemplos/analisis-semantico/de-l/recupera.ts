import type { Nodo } from './arbol.ts';
import { ErrorDeSintaxis, type Lector } from './lector.ts';

export const modo = { alFallar: 'saltar' };

// region: intenta
/** Lee algo. Si está mal, apunta el error y busca por dónde seguir. */
export function intenta(l: Lector, lee: (l: Lector) => Nodo): Nodo[] {
  const antes = l.toca;
  try {
    return [lee(l)];
  } catch (error) {
    if (!(error instanceof ErrorDeSintaxis)) throw error;
    l.errores.push(error);
    if (modo.alFallar === 'saltar') salta(l);
    if (l.toca === antes) l.pasa(); // que siempre se avance
    return [];
  }
}
// endregion

// region: salta
const EMPIEZAN = 'sea var si para devuelve regla estructura'.split(' ');

/** Hasta detrás de un `;`, o hasta algo que pueda empezar otra cosa. */
function salta(l: Lector): void {
  let dentro = 0;
  while (l.mira().clase !== 'fin') {
    if (dentro === 0 && EMPIEZAN.some((palabra) => l.hay(palabra))) return;
    if (dentro === 0 && l.hay('}')) return;
    const { texto } = l.pasa();
    if (texto === '{') dentro += 1;
    if (texto === '}') dentro -= 1;
    if (dentro === 0 && (texto === ';' || texto === '}')) return;
  }
}
// endregion
