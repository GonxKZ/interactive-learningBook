/**
 * `<estratos-taller>`: pone en marcha un taller que ya está impreso en la página. El compilador de L y React se
 * piden cuando está a punto de verse, así que un lector que no llega hasta él no los descarga.
 */
import { HOJAS, type NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';

const ANTES_DE_VERSE = '600px';

const esHoja = (nombre: string): nombre is NombreDeHoja => HOJAS.some((hoja) => hoja === nombre);

async function arrancar(elemento: HTMLElement): Promise<void> {
  const isla = elemento.querySelector<HTMLElement>(':scope > [data-isla]');
  const { programa, hojas = '', prefijo = '', conProgramas } = elemento.dataset;
  if (isla === null || programa === undefined) return;
  const { montar } = await import('./montar.tsx');
  if (!elemento.isConnected) return;
  const props = {
    programa,
    hojas: hojas.split(' ').filter(esHoja),
    conProgramas: conProgramas !== undefined,
  };
  montar(isla, props, prefijo);
  elemento.dataset['vivo'] = '';
}

if (typeof customElements !== 'undefined' && customElements.get('estratos-taller') === undefined) {
  customElements.define(
    'estratos-taller',
    class extends HTMLElement {
      #vigia: IntersectionObserver | null = null;

      connectedCallback(): void {
        if (this.dataset['vivo'] !== undefined || this.#vigia !== null) return;
        this.#vigia = new IntersectionObserver(
          (entradas) => {
            if (!entradas.some(({ isIntersecting }) => isIntersecting)) return;
            this.disconnectedCallback();
            arrancar(this).catch(reportError);
          },
          { rootMargin: ANTES_DE_VERSE },
        );
        this.#vigia.observe(this);
      }

      disconnectedCallback(): void {
        this.#vigia?.disconnect();
        this.#vigia = null;
      }
    },
  );
}
