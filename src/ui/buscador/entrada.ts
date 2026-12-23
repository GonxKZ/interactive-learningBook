/**
 * Lo único del índice alfabético que viene con cada página: Ctrl+K (⌘K en un Mac) y los enlaces que lo abren,
 * los que llevan `data-buscar`. El código se trae al acercarse a un enlace, y el índice, al abrirlo. Si algo
 * falla, el enlace sigue llevando a `/buscar/`.
 *
 * No hay atajo de una sola tecla: a quien dicta por voz se le abriría solo (WCAG 2.1.4).
 */
import type { PaletaAbierta } from './paleta.ts';

const SE_ESCRIBE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

export function ponerEntrada(traer: () => Promise<PaletaAbierta>, paginaDelIndice: string): void {
  let traida: Promise<PaletaAbierta> | null = null;
  /** Lo que se teclea mientras llega la paleta, para no perder ni una letra. */
  let tecleado: string | null = null;

  const paleta = (): Promise<PaletaAbierta> =>
    (traida ??= traer().catch((error: unknown) => {
      traida = null;
      throw error;
    }));
  const abrir = (): void => {
    // En la propia página del índice ya está abierto: solo falta ponerse a escribir.
    const caja = document.querySelector<HTMLInputElement>('.pliego[data-modo="pagina"] input');
    if (caja !== null) {
      caja.focus();
      caja.select();
      return;
    }
    if (tecleado !== null) return;
    tecleado = '';
    paleta().then(
      ({ alternar }) => {
        alternar(tecleado ?? '');
        tecleado = null;
      },
      () => {
        location.assign(`${paginaDelIndice}?q=${encodeURIComponent(tecleado ?? '')}`);
      },
    );
  };

  for (const enlace of document.querySelectorAll('a[data-buscar]')) {
    for (const suceso of ['pointerenter', 'focus']) {
      enlace.addEventListener(suceso, () => {
        paleta().catch(() => undefined);
      });
    }
  }
  document.addEventListener('click', (evento) => {
    const { button, ctrlKey, metaKey, shiftKey, altKey, target } = evento;
    if (evento.defaultPrevented || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return;
    if (!(target instanceof Element) || target.closest('a[data-buscar]') === null) return;
    evento.preventDefault();
    abrir();
  });

  document.addEventListener('keydown', (evento) => {
    const { key, ctrlKey, metaKey, altKey, shiftKey, target } = evento;
    if (evento.defaultPrevented || altKey) return;
    if (ctrlKey || metaKey) {
      if (shiftKey || key.toLowerCase() !== 'k') return;
      // En un campo la combinación es de quien escribe, salvo en el del propio índice: ahí lo cierra.
      const campo = target instanceof Element ? target.closest(SE_ESCRIBE) : null;
      if (campo?.closest('.pliego') === null) return;
      evento.preventDefault();
      abrir();
    } else if (tecleado !== null && key.length === 1) {
      evento.preventDefault();
      tecleado += key;
    }
  });
}
