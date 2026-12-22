/** Mover la ventana por la tabla de sumas, con el dedo o con las dos reglas, y quitar el papel que la tapa. */
import { RESORTES } from '#dominio/fisica/resorte.ts';
import { EN_SU_SITIO, Movil } from '#ui/movimiento/movil.ts';
import { escribirSuma, juzgar, MAYOR, papelCon, ventanaEn } from './sumas.ts';

const TODA =
  'Falla en 32 640 de las 65 536 sumas, casi la mitad. Con los dos números por debajo de 128, en ninguna.';

/** El nodo de texto: al cambiar lo que dice, y no el nodo, el libro no vuelve a componer sus páginas. */
function textoDe(elemento: Element | null): Text {
  const nodo = elemento?.firstChild;
  if (!(nodo instanceof Text)) throw new Error('A la ventana de los mitos le falta un texto');
  return nodo;
}

class VentanaDeSumas extends HTMLElement {
  #puesta = false;

  connectedCallback(): void {
    if (this.#puesta) return;
    this.#puesta = true;
    const mesa = this.querySelector<HTMLElement>('[data-mesa]');
    const papel = this.querySelector<SVGSVGElement>('[data-papel]');
    const quitar = this.querySelector<HTMLButtonElement>('[data-quitar]');
    const primero = this.querySelector<HTMLInputElement>('[data-numero="a"]');
    const segundo = this.querySelector<HTMLInputElement>('[data-numero="b"]');
    if (mesa === null || papel === null || quitar === null || primero === null || segundo === null) return;
    const [hoja, marco] = [papel.querySelector('path'), papel.querySelector('g')];
    const [suma, juicio, mando] = [
      textoDe(this.querySelector('[data-suma]')),
      textoDe(this.querySelector('[data-juicio]')),
      textoDe(quitar),
    ];
    const movil = new Movil(papel);
    let tapada = true;

    const pintar = (): void => {
      const [a, b] = [primero.valueAsNumber, segundo.valueAsNumber];
      const { x, y } = ventanaEn(a, b);
      hoja?.setAttribute('d', papelCon(a, b));
      marco?.setAttribute('transform', `translate(${String(x)} ${String(y)})`);
      suma.data = escribirSuma(a, b);
      juicio.data = tapada ? juzgar(a, b) : TODA;
      mando.data = tapada ? 'Quitar el papel' : 'Volver a taparla';
      quitar.setAttribute('aria-pressed', String(!tapada));
    };
    for (const regla of [primero, segundo]) regla.addEventListener('input', pintar);

    const llevar = ({ clientX, clientY }: PointerEvent): void => {
      const caja = papel.parentElement?.getBoundingClientRect() ?? papel.getBoundingClientRect();
      primero.valueAsNumber = Math.round(((clientX - caja.left) / caja.width) * MAYOR);
      segundo.valueAsNumber = Math.round(((caja.bottom - clientY) / caja.height) * MAYOR);
      pintar();
    };
    mesa.addEventListener('pointerdown', (evento) => {
      if (evento.target instanceof HTMLInputElement || !evento.isPrimary) return;
      // Aquí el dedo lleva la ventana, y no la hoja.
      evento.stopPropagation();
      mesa.setPointerCapture(evento.pointerId);
      llevar(evento);
    });
    mesa.addEventListener('pointermove', (evento) => {
      if (mesa.hasPointerCapture(evento.pointerId)) llevar(evento);
    });

    quitar.addEventListener('click', () => {
      tapada = !tapada;
      const { width } = mesa.getBoundingClientRect();
      void movil.hacia(
        tapada ? EN_SU_SITIO : { x: 0.3 * width, y: -0.5 * width, escala: 1.08, opacidad: 0 },
        {
          resorte: RESORTES.desplazamiento,
        },
      );
      pintar();
    });
    // Al volver atrás el navegador recuerda dónde estaban las reglas.
    if (primero.value !== primero.defaultValue || segundo.value !== segundo.defaultValue) pintar();
  }
}

if (customElements.get('mit-ventana') === undefined) customElements.define('mit-ventana', VentanaDeSumas);
