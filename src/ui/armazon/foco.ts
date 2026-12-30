/** Por dónde sigue el tabulador después de pasar páginas. */
import { hayDialogoEncima } from './encima.ts';

const ENFOCABLES =
  'a[href], button:not(:disabled), summary, input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/**
 * Lo que el tabulador se salta: lo que ahora no se ve, y lo que repite otra cosa, como los nombres de un dibujo. Si se le
 * diera el foco a algo escondido no lo cogería, y la tecla no haría nada.
 */
const loCoge = (uno: HTMLElement): boolean =>
  uno.tabIndex >= 0 && uno.checkVisibility({ visibilityProperty: true });

interface Libro {
  readonly paginas: HTMLElement;
  /** El botón de pasar a la siguiente: es lo que hay después de lo último de esta página. */
  readonly siguiente: () => HTMLElement | undefined;
  /** La primera de las páginas que se tienen delante. */
  readonly pagina: () => number;
  readonly paginaDe: (elemento: Element) => number | null;
  readonly aLaVista: (elemento: Element) => boolean;
}

/**
 * El navegador sigue desde donde se quedó el foco, que puede estar muchas hojas atrás: el libro volvería a
 * ellas. Si el foco no está en lo que se ve, el tabulador entra por el principio de esta página, y con
 * mayúsculas, por lo último de las anteriores.
 */
export function llevarElTabulador({ paginas, siguiente, pagina, paginaDe, aLaVista }: Libro): void {
  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Tab' || evento.defaultPrevented || evento.ctrlKey || evento.altKey || evento.metaKey)
      return;
    if (hayDialogoEncima()) return;
    const foco = document.activeElement;
    const perdido = foco === null || foco === document.body || foco === paginas;
    if (pagina() === 1 || (!perdido && (!paginas.contains(foco) || aLaVista(foco)))) return;
    const antes: HTMLElement[] = [];
    let aqui: HTMLElement | undefined;
    for (const uno of paginas.querySelectorAll<HTMLElement>(ENFOCABLES)) {
      const suya = loCoge(uno) ? paginaDe(uno) : null;
      if (suya === null) continue;
      if (suya >= pagina()) {
        aqui = uno;
        break;
      }
      antes.push(uno);
    }
    const destino = evento.shiftKey ? antes.at(-1) : (aqui ?? siguiente());
    if (destino === undefined) return;
    evento.preventDefault();
    destino.focus({ preventScroll: true });
  });
}
