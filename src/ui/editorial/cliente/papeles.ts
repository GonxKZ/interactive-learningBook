/**
 * Los papeles de una tabla, en el navegador: tocar cualquier parte de una fila abre el suyo, que sale debajo
 * de ella sin salirse de la página del libro y enciende las filas con las que se relaciona. Se recoge al
 * tocar otra vez, al tocar fuera, con Escape y al pasar la hoja.
 */
import { colocar } from './colocar.ts';
import type { Caja } from './colocar.ts';

const MARGEN = 8;
const SEPARACION = 2;
/** Por debajo de esto no se lee bien, aunque la tabla sea más estrecha. */
const ANCHO_MINIMO = 280;

const cajaDe = (elemento: Element): Caja => {
  const { left, right, top, bottom } = elemento.getBoundingClientRect();
  return { izquierda: left, derecha: right, arriba: top, abajo: bottom };
};

/** Lo que se ve de la página del libro o, si la tabla no está en un libro, de la ventana. */
function hojaDe(figura: Element): Caja {
  const ventana = {
    izquierda: 0,
    arriba: 0,
    derecha: document.documentElement.clientWidth,
    abajo: window.innerHeight,
  };
  const libro = figura.closest('[data-libro]');
  if (libro === null) return ventana;
  const caja = cajaDe(libro);
  return {
    izquierda: Math.max(caja.izquierda, ventana.izquierda),
    arriba: Math.max(caja.arriba, ventana.arriba),
    derecha: Math.min(caja.derecha, ventana.derecha),
    abajo: Math.min(caja.abajo, ventana.abajo),
  };
}

export function montarPapeles(figura: HTMLElement): (() => void) | null {
  const papeles = [...figura.querySelectorAll<HTMLElement>('.ed-papel')];
  if (papeles.length === 0) return null;
  const oyentes = new AbortController();
  const { signal } = oyentes;

  const papelDe = (id: string | null | undefined) => papeles.find((papel) => papel.id === id);
  const celdaDe = (papel: HTMLElement) =>
    figura.querySelector<HTMLElement>(`:is(th, td)[data-papel="${CSS.escape(papel.id)}"]`);
  const abierto = () => papeles.find((papel) => papel.matches(':popover-open'));
  const cerrar = () => {
    abierto()?.hidePopover();
  };

  const situar = (papel: HTMLElement) => {
    const celda = celdaDe(papel);
    const fila = celda?.closest('tr');
    const marco = celda?.closest('.ed-comparativa-marco');
    if (celda === null || fila === null || fila === undefined || marco === null || marco === undefined)
      return;
    const hoja = hojaDe(figura);
    // La tabla puede ser más ancha que su marco: el papel sale a lo ancho de lo que se ve.
    const { izquierda, derecha } = cajaDe(marco);
    const { arriba, abajo } = cajaDe(papel.dataset['deCelda'] === undefined ? fila : celda);
    const ancho = Math.max(ANCHO_MINIMO, derecha - izquierda);
    papel.style.width = `${Math.min(ancho, hoja.derecha - hoja.izquierda - 2 * MARGEN)}px`;
    papel.style.maxHeight = 'none';
    const sitio = colocar(
      {
        izquierda: izquierda - hoja.izquierda,
        derecha: derecha - hoja.izquierda,
        arriba: arriba - hoja.arriba,
        abajo: abajo - hoja.arriba,
      },
      {
        ventana: { ancho: hoja.derecha - hoja.izquierda, alto: hoja.abajo - hoja.arriba },
        reservaArriba: 0,
        margen: MARGEN,
        separacion: SEPARACION,
        columna: null,
      },
      // El alto sin la vuelta del papel al desplegarse, que `getBoundingClientRect` sí contaría.
      { anchoPreferido: ancho, altoNatural: papel.offsetHeight, altoMinimo: 0 },
      { desplazar: false },
    );
    if (sitio.modo === 'desplazar') return;
    papel.dataset['modo'] = sitio.modo;
    papel.style.left = `${sitio.x + hoja.izquierda}px`;
    papel.style.top = `${sitio.y + hoja.arriba}px`;
    papel.style.width = `${sitio.ancho}px`;
    papel.style.maxHeight = `${sitio.altoMaximo}px`;
  };

  const abrir = (papel: HTMLElement) => {
    const boton = figura.querySelector<HTMLButtonElement>(
      `.ed-toca[popovertarget="${CSS.escape(papel.id)}"]`,
    );
    cerrar();
    papel.showPopover(boton === null ? {} : { source: boton });
    situar(papel);
  };

  const marcar = (papel: HTMLElement, tocada: boolean) => {
    const celda = celdaDe(papel);
    const suya = papel.dataset['deCelda'] === undefined ? celda?.closest('tr') : celda;
    suya?.toggleAttribute('data-tocada', tocada);
    for (const id of (papel.dataset['con'] ?? '').split(' ')) {
      const otra = papelDe(id);
      if (otra === undefined) continue;
      const vecina = otra.dataset['deCelda'] === undefined ? celdaDe(otra)?.closest('tr') : celdaDe(otra);
      vecina?.toggleAttribute('data-vecina', tocada);
    }
  };

  // Tocar fuera cierra el papel antes de que llegue el clic: hay que recordar cuál estaba abierto.
  let habia: HTMLElement | undefined;
  figura.addEventListener('pointerdown', () => (habia = abierto()), { signal, capture: true });

  figura.addEventListener(
    'click',
    (evento) => {
      const objetivo = evento.target instanceof Element ? evento.target : null;
      const boton = objetivo?.closest<HTMLElement>('[popovertarget]');
      const dentro = objetivo?.closest('.ed-papel');
      if (evento.button !== 0 || (boton === null && (dentro !== null || objetivo?.closest('a') !== null)))
        return;
      // Quien está seleccionando texto de la tabla no quiere abrir nada.
      if (boton === null && document.getSelection()?.isCollapsed === false) return;
      const papel = papelDe(
        boton?.getAttribute('popovertarget') ??
          objetivo?.closest<HTMLElement>('[data-papel]')?.dataset['papel'],
      );
      if (papel === undefined) return;
      evento.preventDefault();
      // Con el teclado no ha habido `pointerdown`, y lo que estuviera abierto sigue abierto.
      const estaba = evento.detail === 0 ? abierto() : habia;
      habia = undefined;
      if (estaba === papel) cerrar();
      else abrir(papel);
    },
    { signal },
  );

  for (const papel of papeles) {
    papel.addEventListener(
      'beforetoggle',
      (evento) => {
        marcar(papel, evento.newState === 'open');
      },
      { signal },
    );
  }

  const recolocar = (evento: Event) => {
    const papel = abierto();
    // Quien se desplaza por dentro del papel lo está leyendo: ahí no hay que tocar nada.
    if (papel === undefined || evento.target === papel) return;
    situar(papel);
  };
  window.addEventListener('resize', recolocar, { signal });
  window.addEventListener('scroll', recolocar, { signal, capture: true, passive: true });
  figura.closest('[data-libro]')?.addEventListener('libro:antes-de-pasar', cerrar, { signal });

  return () => {
    cerrar();
    oyentes.abort();
  };
}
