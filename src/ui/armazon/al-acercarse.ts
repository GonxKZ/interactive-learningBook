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
  const libro = document.querySelector<HTMLElement>('[data-libro]');
  const paginas = libro?.querySelector('.paginas') ?? null;
  const despiertos = new AbortController();
  const { signal } = despiertos;
  let pedido: Promise<void> | null = null;

  const pedir = async (): Promise<void> => {
    try {
      await traer();
      despiertos.abort();
    } catch {
      // Sin conexión, se queda como en el papel. La próxima vez que esté cerca se vuelve a pedir.
      pedido = null;
    }
  };
  const despertar = (): Promise<void> => (pedido ??= pedir());

  /** El último toque, que está esperando al código. Si después se toca otra cosa o se pasa la hoja, ya no vale. */
  let toque: MouseEvent | null = null;
  let repitiendo = false;
  /**
   * Lo que se toca antes de tiempo se retiene entero y se repite cuando hay quien lo atienda. Si el código no llega, se
   * repite igual: la lista de pasos se abre, y el número de un recorrido lleva a donde llevaría sin JavaScript.
   */
  const alTocar = (suceso: MouseEvent): void => {
    if (repitiendo) return;
    toque = null;
    const { target, ctrlKey, metaKey, shiftKey } = suceso;
    if (!(target instanceof Element) || target.closest(elemento) === null) return;
    // Un enlace que sale de la página, o el que se abre en otra pestaña, hace lo suyo.
    const sale = target.closest('a')?.getAttribute('href')?.startsWith('#') === false;
    if (sale || ctrlKey || metaKey || shiftKey) return;
    suceso.preventDefault();
    suceso.stopPropagation();
    toque = suceso;
    void despertar().then(() => {
      if (toque !== suceso) return;
      toque = null;
      repitiendo = true;
      target.dispatchEvent(new MouseEvent('click', suceso));
      repitiendo = false;
    });
  };
  // En el cuerpo, al subir: lo que ha resultado ser un arrastre ya no llega hasta aquí, y el libro aún no lo ha atendido.
  document.body.addEventListener('click', alTocar, { signal });

  if (libro === null || paginas === null) {
    // Fuera del libro, la página es de eso que se toca, y no hay nada que esperar.
    void despertar();
    return;
  }
  /**
   * El que ocupa varias páginas cuenta en todas. Un `IntersectionObserver` solo mira la primera, y en un programa largo el
   * dibujo va en la última: quien volvía a él con la dirección lo encontraba dormido.
   */
  const hayUnoCerca = (): boolean => {
    const { left, right, width } = paginas.getBoundingClientRect();
    return [...paginas.querySelectorAll(elemento)].some((uno) =>
      [...uno.getClientRects()].some((trozo) => trozo.right > left - width && trozo.left < right + width),
    );
  };
  const mirar = (): void => {
    if (hayUnoCerca()) void despertar();
  };
  libro.addEventListener('libro:pagina-quieta', mirar, { signal });
  // De la respuesta cerrada de un ejercicio solo tiene sitio el principio. Lo que va más abajo, cuando se abre.
  libro.addEventListener('toggle', mirar, { capture: true, signal });
  libro.addEventListener(
    'libro:antes-de-pasar',
    () => {
      toque = null;
    },
    { signal },
  );
  if (libro.dataset['abierto'] !== undefined) mirar();
}
