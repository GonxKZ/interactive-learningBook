/** El muro de los mitos: están rasgados los que el lector ya ha puesto a prueba, acertara o no. */
import { progreso } from '#ui/armazon/progreso.ts';
import { rasgarTira } from '#ui/editorial/papel/tira.ts';

class Muro extends HTMLElement {
  connectedCallback(): void {
    void Promise.all([progreso.todas(), document.fonts.ready]).then(([marcas]) => {
      const probados = new Set(
        marcas.flatMap((marca) => (marca.clase === 'apuesta' ? [marca.elemento] : [])),
      );
      for (const enlace of this.querySelectorAll<HTMLElement>('[data-mito]')) {
        const [numero, tira] = [
          Number(enlace.dataset['mito']),
          enlace.querySelector<HTMLElement>('[data-tira]'),
        ];
        if (tira !== null && probados.has(`mito:${numero}`)) rasgarTira(tira, numero, false);
      }
    });
  }
}

if (customElements.get('mit-muro') === undefined) customElements.define('mit-muro', Muro);
