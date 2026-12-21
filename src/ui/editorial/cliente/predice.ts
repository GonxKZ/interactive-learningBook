/**
 * Una predicción en marcha: elegir una opción es apostar. La elegida se marca, las demás dejan de
 * responder sin perder el foco, se dice si acierta y se abre la respuesta.
 *
 * Qué opción acierta viene en el HTML (`data-acierta`), calculado al construir. Si no se sabe, porque la
 * página no tenía los resultados del programa, se abre la respuesta sin decir nada más.
 */
import { enumerar } from '../cajon/citar.ts';

const texto = (elemento: Element) => elemento.textContent.replace(/\s+/gu, ' ').trim();

function apostar(prediccion: HTMLElement, elegida: HTMLButtonElement): void {
  const botones = [...prediccion.querySelectorAll<HTMLButtonElement>('button.ed-opcion')];
  for (const boton of botones) {
    boton.setAttribute('aria-disabled', 'true');
    boton.setAttribute('aria-pressed', String(boton === elegida));
  }
  const buenas = botones.filter((boton) => boton.dataset['acierta'] === 'true');
  const citadas = buenas.map((boton) => `«${texto(boton)}»`);
  const resultado = prediccion.querySelector('[data-resultado]');
  if (resultado !== null) {
    resultado.textContent =
      elegida.dataset['acierta'] === undefined
        ? 'La respuesta está debajo.'
        : buenas.includes(elegida)
          ? 'Aciertas.'
          : `No es esa: ${citadas.length === 1 ? 'acierta' : 'aciertan'} ${enumerar(citadas)}.`;
  }
  const respuesta = prediccion.querySelector<HTMLDetailsElement>('details[data-respuesta]');
  if (respuesta !== null) respuesta.open = true;
}

class Prediccion extends HTMLElement {
  #lista = false;

  connectedCallback(): void {
    if (this.#lista) return;
    this.#lista = true;
    for (const boton of this.querySelectorAll<HTMLButtonElement>('button.ed-opcion')) {
      boton.disabled = false;
      boton.setAttribute('aria-pressed', 'false');
    }
    this.addEventListener('click', (evento) => {
      if (this.dataset['apostado'] !== undefined) return;
      const boton = evento.target instanceof Element ? evento.target.closest('button.ed-opcion') : null;
      if (!(boton instanceof HTMLButtonElement)) return;
      this.dataset['apostado'] = '';
      apostar(this, boton);
    });
  }
}

if (customElements.get('ed-predice') === undefined) customElements.define('ed-predice', Prediccion);
