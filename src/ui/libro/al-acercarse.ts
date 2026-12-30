/**
 * Cuándo llega el código de las láminas.
 *
 * Es el archivo más grande de la página de lectura, y hasta que no hay una delante no hace falta. Se pide con la lámina
 * en las páginas que se ven, en las de antes o en las de después, y también al señalar una palabra del texto que lleva a
 * ella. Cada lámina despierta cuando le toca: al hacerlo mide sus relatos, y todas a la vez pararían la página.
 */
type Preparar = (raiz: HTMLElement) => void;

const traerlo = async (): Promise<Preparar> => (await import('./levantable.ts')).prepararLevantable;

const LLEVAN = '[data-senala], [data-caso], [data-paso], [data-con-otros]';

/** A qué lámina lleva una palabra: la que dice, o en la que está. */
export const laminaDe = (palabra: HTMLElement): string | undefined =>
  palabra.dataset['deLamina'] ?? palabra.closest<HTMLElement>('.levantable')?.dataset['lamina'];

export function esperarALasLaminas(traer: () => Promise<Preparar> = traerlo): void {
  const dormidas = new Map(
    [...document.querySelectorAll<HTMLElement>('.levantable:not([data-viva])')].map((raiz) => [
      raiz.dataset['lamina'],
      raiz,
    ]),
  );
  let pedido: Promise<Preparar> | null = null;

  const despertar = async (raiz: HTMLElement): Promise<void> => {
    try {
      const preparar = await (pedido ??= traer());
      if (!dormidas.delete(raiz.dataset['lamina'])) return;
      observador.unobserve(raiz);
      preparar(raiz);
    } catch {
      // Sin conexión, la lámina se queda como en el papel. La próxima vez se vuelve a pedir.
      pedido = null;
    }
  };

  const observador = new IntersectionObserver(
    (vistas) => {
      for (const { isIntersecting, target } of vistas)
        if (isIntersecting && target instanceof HTMLElement) void despertar(target);
    },
    // Las páginas van una al lado de otra: a un ancho a cada lado están la de antes y la de después.
    { root: document.querySelector('.paginas'), rootMargin: '0px 100%' },
  );
  for (const raiz of dormidas.values()) observador.observe(raiz);

  const laQueDuerme = (suceso: Event): { palabra: HTMLElement; raiz: HTMLElement } | null => {
    const palabra = suceso.target instanceof Element ? suceso.target.closest<HTMLElement>(LLEVAN) : null;
    const raiz = palabra === null ? undefined : dormidas.get(laminaDe(palabra));
    return palabra === null || raiz === undefined ? null : { palabra, raiz };
  };
  const adelantarse = (suceso: Event): void => {
    const hallada = laQueDuerme(suceso);
    if (hallada !== null) void despertar(hallada.raiz);
  };
  document.addEventListener('pointerover', adelantarse, { passive: true });
  document.addEventListener('focusin', adelantarse, { passive: true });
  /** Los toques que ya han esperado. Si el código no ha llegado, la palabra hace lo que cualquier enlace. */
  const repetidos = new WeakSet<HTMLElement>();
  // Si se toca antes de que esté lista, el toque la espera: se repite en cuanto hay quien lo atienda.
  document.addEventListener(
    'click',
    (suceso) => {
      const hallada = laQueDuerme(suceso);
      if (hallada === null || repetidos.delete(hallada.palabra)) return;
      if (suceso.ctrlKey || suceso.metaKey || suceso.shiftKey) return;
      suceso.preventDefault();
      suceso.stopPropagation();
      void despertar(hallada.raiz).then(() => {
        repetidos.add(hallada.palabra);
        hallada.palabra.click();
        repetidos.delete(hallada.palabra);
      });
    },
    { capture: true },
  );
}
