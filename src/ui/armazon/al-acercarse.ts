/**
 * Cuándo llega el código de lo que se toca.
 *
 * Un programa que se ejecuta, una lámina o una caja de partículas pesan más que la propia página, y muchas veces están
 * veinte hojas más adelante. Hasta que hay uno en las páginas que se ven, en las de antes o en las de después, su
 * código no hace falta: lo que se ve es lo que está impreso. Al llegar despiertan todos los de su clase.
 *
 * Las láminas que se levantan esperan por su cuenta (`src/ui/libro/al-acercarse.ts`), porque se preparan de una en una.
 */
export function traerAlAcercarse(elemento: string, traer: () => Promise<unknown>): void {
  if (customElements.get(elemento) !== undefined) return;
  let pedido: Promise<boolean> | null = null;

  const pedir = async (): Promise<boolean> => {
    try {
      await traer();
      observador.disconnect();
      document.removeEventListener('click', alTocar, true);
      return true;
    } catch {
      // Sin conexión, se queda como en el papel. La próxima vez que esté cerca se vuelve a pedir.
      pedido = null;
      return false;
    }
  };
  const despertar = (): Promise<boolean> => (pedido ??= pedir());

  /** Si se toca antes de que esté listo, el toque lo espera y se repite. Un enlace hace lo suyo. */
  const alTocar = ({ target }: MouseEvent): void => {
    if (!(target instanceof HTMLElement || target instanceof SVGElement)) return;
    if (target.closest(elemento) === null || target.closest('a') !== null) return;
    void despertar().then((listo) => {
      if (listo) target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  };

  const observador = new IntersectionObserver(
    (vistas) => {
      if (vistas.some(({ isIntersecting }) => isIntersecting)) void despertar();
    },
    // Las páginas van una al lado de otra: a un ancho a cada lado están la de antes y la de después.
    { root: document.querySelector('.paginas'), rootMargin: '100%' },
  );
  for (const uno of document.querySelectorAll(elemento)) observador.observe(uno);
  document.addEventListener('click', alTocar, true);
}
