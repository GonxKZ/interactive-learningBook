/**
 * Lo que se puede pedir desde el buscador en la página que está abierta. Sale de la propia página: cada
 * mando con `data-mando` y los enlaces al capítulo anterior y al siguiente. Un mando nuevo aparece aquí solo.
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
  { rel: 'next', titulo: 'Ir al capítulo siguiente', otras: ['próximo', 'adelante'] },
  { rel: 'prev', titulo: 'Volver al capítulo anterior', otras: ['atrás'] },
] as const;

export function ordenesDeLaPagina(pagina: Document): readonly OrdenDeLaPagina[] {
  const mandos = [...pagina.querySelectorAll<HTMLElement>('button[data-mando]')].map((mando) => ({
    id: `mando-${mando.dataset['mando'] ?? ''}`,
    titulo: limpiar(mando.getAttribute('aria-label') ?? mando.textContent),
    detalle: '',
    tecla: teclaDe(mando),
    otras: [mando.dataset['mando'] ?? ''],
    hacer: () => {
      mando.click();
    },
  }));
  const vecinos = VECINOS.flatMap(({ rel, titulo, otras }) => {
    const enlace = pagina.querySelector<HTMLAnchorElement>(`a[rel~="${rel}"]`);
    if (enlace === null) return [];
    const suyo = enlace.querySelector('.titulo') ?? enlace;
    return [
      {
        id: rel,
        titulo,
        detalle: limpiar(suyo.textContent),
        tecla: null,
        otras,
        hacer: () => {
          enlace.click();
        },
      },
    ];
  });
  return [...vecinos, ...mandos];
}
