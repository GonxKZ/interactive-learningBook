/**
 * Los papeles de una tabla, en el navegador: tocar una celda abre el suyo, que sale junto a su fila sin
 * salirse de la página del libro y enciende las celdas y las filas con las que se relaciona. Con las flechas
 * se pasa a la celda de al lado, y si había un papel abierto se abre el de esa. Se recoge al tocar otra vez,
 * al tocar fuera, con Escape y al pasar la hoja.
 */
import type { Caja } from './colocar.ts';
import { SITIOS, sitioDelPapel } from './sitio-del-papel.ts';
import type { Sitio } from './sitio-del-papel.ts';

const MARGEN = 8;
const SEPARACION = 2;
/** Por debajo de esto no se lee bien, aunque la tabla sea más estrecha. */
const ANCHO_MINIMO = 280;

/** Cuántas filas y cuántas columnas mueve cada flecha. */
const FLECHAS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const cajaDe = (elemento: Element): Caja => {
  const { left, right, top, bottom } = elemento.getBoundingClientRect();
  return { izquierda: left, derecha: right, arriba: top, abajo: bottom };
};

/** La misma caja, medida desde la esquina de la hoja. */
const desde = (hoja: Caja, { izquierda, derecha, arriba, abajo }: Caja): Caja => ({
  izquierda: izquierda - hoja.izquierda,
  derecha: derecha - hoja.izquierda,
  arriba: arriba - hoja.arriba,
  abajo: abajo - hoja.arriba,
});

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

  /** Lo que se enciende con un papel: su celda, o la fila entera si el papel es de la fila. */
  const suyaDe = (papel: HTMLElement) => {
    const celda = celdaDe(papel);
    return papel.dataset['deCelda'] === undefined ? celda?.closest('tr') : celda;
  };
  const vecinasDe = (papel: HTMLElement): readonly Element[] =>
    (papel.dataset['con'] ?? '').split(' ').flatMap((id) => {
      const otro = papelDe(id);
      const vecina = otro === undefined ? null : suyaDe(otro);
      return vecina === null || vecina === undefined ? [] : [vecina];
    });
  const sitioDe = (papel: HTMLElement): Sitio | null =>
    SITIOS.find((sitio) => sitio === papel.dataset['modo']) ?? null;

  const situar = (papel: HTMLElement, previo: Sitio | null = null) => {
    const fila = celdaDe(papel)?.closest('tr');
    const marco = fila?.closest('.ed-comparativa-marco');
    if (fila === null || fila === undefined || marco === null || marco === undefined) return;
    const hoja = hojaDe(figura);
    const [ancho, alto] = [hoja.derecha - hoja.izquierda, hoja.abajo - hoja.arriba];
    // La tabla puede ser más ancha que su marco: el papel sale a lo ancho de lo que se ve.
    const tabla = desde(hoja, cajaDe(marco));
    const suyo = Math.min(Math.max(ANCHO_MINIMO, tabla.derecha - tabla.izquierda), ancho - 2 * MARGEN);
    papel.style.width = `${suyo}px`;
    papel.style.maxHeight = 'none';
    const { sitio, arriba, altoMaximo } = sitioDelPapel(
      {
        hoja: { ancho, alto },
        fila: desde(hoja, cajaDe(fila)),
        tabla,
        vecinas: vecinasDe(papel).map((vecina) => desde(hoja, cajaDe(vecina))),
        // El alto sin la vuelta del papel al desplegarse, que `getBoundingClientRect` sí contaría.
        alto: papel.offsetHeight,
        margen: MARGEN,
        separacion: SEPARACION,
      },
      previo,
    );
    papel.dataset['modo'] = sitio;
    const izquierda = Math.min(Math.max(tabla.izquierda, MARGEN), ancho - MARGEN - suyo);
    papel.style.left = `${izquierda + hoja.izquierda}px`;
    papel.style.top = `${arriba + hoja.arriba}px`;
    papel.style.maxHeight = `${altoMaximo}px`;
  };

  /** La primera columna no se mueve. Si tapa parte de la celda que se abre, la tabla se desplaza hasta que se ve. */
  const destapar = (celda: HTMLElement) => {
    const fija = celda.parentElement?.firstElementChild;
    const marco = celda.closest('.ed-comparativa-marco');
    if (marco === null || fija === null || fija === undefined || fija === celda) return;
    marco.scrollLeft -= Math.max(0, cajaDe(fija).derecha - cajaDe(celda).izquierda);
  };

  const abrir = (papel: HTMLElement) => {
    const boton = figura.querySelector<HTMLButtonElement>(
      `.ed-toca[popovertarget="${CSS.escape(papel.id)}"]`,
    );
    cerrar();
    const celda = celdaDe(papel);
    if (celda !== null) destapar(celda);
    papel.showPopover(boton === null ? {} : { source: boton });
    situar(papel);
  };

  const marcar = (papel: HTMLElement, tocada: boolean) => {
    suyaDe(papel)?.toggleAttribute('data-tocada', tocada);
    for (const vecina of vecinasDe(papel)) vecina.toggleAttribute('data-vecina', tocada);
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

  /** El botón de la celda de al lado, sin contar las filas que estén escondidas. */
  const alLado = (celda: HTMLElement, [filas, columnas]: readonly [number, number]) => {
    const rejilla = [...figura.querySelectorAll('tbody tr')].flatMap((fila) =>
      fila.checkVisibility() ? [[...fila.querySelectorAll<HTMLElement>('[data-papel]')]] : [],
    );
    const lugar = rejilla.findIndex((fila) => fila.includes(celda));
    const columna = rejilla[lugar]?.indexOf(celda) ?? -1;
    return rejilla[lugar + filas]?.[columna + columnas]?.querySelector<HTMLElement>('.ed-toca');
  };

  figura.addEventListener(
    'keydown',
    (evento) => {
      const flecha = FLECHAS[evento.key];
      if (flecha === undefined || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey)
        return;
      const objetivo = evento.target instanceof Element ? evento.target : null;
      const leido = objetivo?.closest<HTMLElement>('.ed-papel') ?? null;
      // Un papel que no cabe entero se lee desplazándolo, y para eso son las flechas de arriba y abajo.
      if (leido !== null && flecha[0] !== 0 && leido.scrollHeight > leido.clientHeight + 1) return;
      const celda =
        leido === null ? objetivo?.closest('.ed-toca')?.closest<HTMLElement>('[data-papel]') : celdaDe(leido);
      const boton = celda === null || celda === undefined ? null : alLado(celda, flecha);
      if (boton === null || boton === undefined) return;
      evento.preventDefault();
      const papel = abierto() === undefined ? undefined : papelDe(boton.getAttribute('popovertarget'));
      boton.focus();
      if (papel !== undefined) abrir(papel);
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
    situar(papel, sitioDe(papel));
  };
  window.addEventListener('resize', recolocar, { signal });
  window.addEventListener('scroll', recolocar, { signal, capture: true, passive: true });
  figura.closest('[data-libro]')?.addEventListener('libro:antes-de-pasar', cerrar, { signal });

  return () => {
    cerrar();
    oyentes.abort();
  };
}
