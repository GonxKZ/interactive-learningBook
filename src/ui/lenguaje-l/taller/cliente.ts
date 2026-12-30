/**
 * `<estratos-taller>`: pone en marcha un taller que ya está impreso en la página. El compilador de L y React se
 * piden con el taller en las páginas de al lado, así que un lector que no llega hasta él no los descarga.
 */
import { esDeCodigo, HOJAS, type NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';

const esHoja = (nombre: string): nombre is NombreDeHoja => HOJAS.some((hoja) => hoja === nombre);

async function arrancar(elemento: HTMLElement): Promise<void> {
  const isla = elemento.querySelector<HTMLElement>(':scope > [data-isla]');
  const { programa, hojas = '', abierta = '', prefijo = '', conProgramas } = elemento.dataset;
  if (isla === null || programa === undefined) return;
  const { montar } = await import('./montar.tsx');
  const props = {
    programa,
    hojas: hojas.split(' ').filter(esHoja),
    abierta: esHoja(abierta) && esDeCodigo(abierta) ? abierta : undefined,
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
      /** El libro cambia el taller de sitio para que empiece un pliego, y puede hacerlo mientras se descarga. */
      #pedido = false;

      connectedCallback(): void {
        if (this.#pedido) return;
        // En el libro las páginas van una al lado de otra: a un ancho a cada lado están la de antes y la de después.
        const paginas = this.closest('.paginas');
        this.#vigia = new IntersectionObserver(
          (entradas) => {
            if (!entradas.some(({ isIntersecting }) => isIntersecting)) return;
            this.disconnectedCallback();
            this.#pedido = true;
            arrancar(this).catch(reportError);
          },
          { root: paginas, rootMargin: paginas === null ? '600px' : '0px 100%' },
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
