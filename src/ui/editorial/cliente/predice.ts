/** Una predicción en marcha. Lo que pasa al apostar está en `apuesta.ts`. */
import { prepararApuesta } from './apuesta.ts';

class Prediccion extends HTMLElement {
  #lista = false;

  connectedCallback(): void {
    if (this.#lista) return;
    this.#lista = true;
    prepararApuesta(this);
  }
}

if (customElements.get('ed-predice') === undefined) customElements.define('ed-predice', Prediccion);
