/**
 * Lo que se puede pedir desde el buscador en la página que está abierta. Sale de la propia página: cada
 * mando con `data-mando` y el capítulo anterior y el siguiente, que están en un enlace o en el propio libro.
 * Un mando nuevo aparece aquí solo. Los de dentro de una lámina no: son de la pieza que esté levantada.
 */
import type { Orden } from '#aplicacion/busqueda/ordenes.ts';

export interface OrdenDeLaPagina extends Orden {
  readonly hacer: () => void;
}

const limpiar = (texto: string | null | undefined): string => (texto ?? '').replace(/\s+/gu, ' ').trim();

/** `T` y no `t`: las teclas se enseñan como están escritas en el teclado. */
function teclaDe(elemento: Element): string | null {
  const [primera = ''] = limpiar(elemento.getAttribute('aria-keyshortcuts')).split(' ');
  return primera === '' ? null : primera.toUpperCase();
}

const VECINOS = [
  { rel: 'next', dato: 'siguiente', titulo: 'Ir al capítulo siguiente', otras: ['próximo', 'adelante'] },
  { rel: 'prev', dato: 'anterior', titulo: 'Volver al capítulo anterior', otras: ['atrás'] },
] as const;

export function ordenesDeLaPagina(pagina: Document): readonly OrdenDeLaPagina[] {
  const mandos = [...pagina.querySelectorAll<HTMLElement>('button[data-mando]')]
    .filter((mando) => mando.closest('[data-lamina]') === null)
    .map((mando) => ({
      id: `mando-${mando.dataset['mando'] ?? ''}`,
      titulo: limpiar(mando.getAttribute('aria-label') ?? mando.textContent),
      detalle: '',
      tecla: teclaDe(mando),
      otras: [mando.dataset['mando'] ?? ''],
      hacer: () => {
        mando.click();
      },
    }));
  const libro = pagina.querySelector<HTMLElement>('[data-libro]');
  const vecinos = VECINOS.flatMap(({ rel, dato, titulo, otras }) => {
    const enlace = pagina.querySelector<HTMLAnchorElement>(`a[rel~="${rel}"]`);
    const direccion = enlace?.href ?? libro?.dataset[dato];
    if (direccion === undefined) return [];
    const detalle = limpiar((enlace?.querySelector('.titulo') ?? enlace)?.textContent);
    const hacer = (): void => {
      pagina.location.assign(direccion);
    };
    return [{ id: rel, titulo, detalle, tecla: null, otras, hacer }];
  });
  return [...vecinos, ...mandos];
}
