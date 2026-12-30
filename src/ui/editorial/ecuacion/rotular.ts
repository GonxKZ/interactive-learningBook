/**
 * Pone el nombre de cada símbolo junto a la fórmula, con una línea que baja o sube hasta él. Los nombres ya están escritos en
 * la página, sin verse: así se sabe lo que ocupan sin tener que cambiar nada para medirlos.
 */
import { repartirRotulos } from '#dominio/explicaciones/formula/rotulos.ts';

/** Más corta, la línea no lleva a ningún sitio: es un punto junto al nombre, y se lee como un apóstrofo. */
const LINEA_MINIMA = 5;

const corta = (uno: DOMRect, x: number): boolean => uno.left - 1 < x && x < uno.right + 1;

/**
 * Pone los de varias fórmulas a la vez. Primero se miran todas y luego se escriben todas: si fuera una detrás de otra, el
 * navegador tendría que colocar el capítulo de nuevo para mirar la siguiente.
 */
export function rotular(...figuras: readonly HTMLElement[]): void {
  for (const escribir of figuras.map(preparar)) escribir?.();
}

/** Lo que se escribió la última vez en cada fórmula. Si sale lo mismo, no se toca. */
const escritos = new WeakMap<HTMLElement, string>();

/** Mira una fórmula y devuelve cómo escribirla, o `null` si no hay nada que cambiar. */
function preparar(figura: HTMLElement): (() => void) | null {
  const lamina = figura.querySelector<HTMLElement>('[data-lamina]');
  const formula = figura.querySelector<HTMLElement>('[data-formula]');
  const hueco = figura.querySelector<HTMLElement>('[data-rotulos]');
  if (lamina === null || formula === null || hueco === null) return null;
  const caja = lamina.getBoundingClientRect();
  const deFormula = formula.getBoundingClientRect();
  /** Lo que una línea no puede atravesar: las letras y las rayas de las fracciones. */
  const obstaculos = [...formula.querySelectorAll<HTMLElement>('.katex-html *')]
    .filter(
      (pieza) => pieza.childElementCount === 0 && (pieza.textContent !== '' || pieza.matches('.frac-line')),
    )
    .map((pieza) => pieza.getBoundingClientRect())
    .filter(({ width }) => width > 0);

  const rotulos = [...hueco.querySelectorAll<HTMLElement>('.ec-rotulo')];
  const sitios = rotulos.flatMap((rotulo) => {
    const simbolo = rotulo.dataset['simbolo'] ?? '';
    const veces = [...formula.querySelectorAll(`[data-simbolo="${simbolo}"]`)].map((vez) => {
      const { left, right, top, bottom } = vez.getBoundingClientRect();
      const x = (left + right) / 2;
      const libre = (hacia: 'abajo' | 'arriba') =>
        !obstaculos.some(
          (otro) => corta(otro, x) && (hacia === 'abajo' ? otro.top >= bottom - 2 : otro.bottom <= top + 2),
        );
      return { x, top, bottom, abajo: libre('abajo'), arriba: libre('arriba') };
    });
    const vez = veces.find(({ abajo }) => abajo) ?? veces.find(({ arriba }) => arriba);
    return vez === undefined ? [] : [{ rotulo, simbolo, ancho: rotulo.offsetWidth, ...vez }];
  });
  sitios.sort((uno, otro) => uno.x - otro.x);
  const reparto = repartirRotulos(
    sitios.map(({ x, ancho, abajo, arriba }) => ({ x: x - caja.left, ancho, abajo, arriba })),
    caja.width,
  );

  // Todo se cuenta desde lo alto de la fórmula: aunque se abran renglones encima, ella y sus nombres bajan a la vez.
  const alto = rotulos[0]?.offsetHeight ?? 0;
  const puestos = sitios.flatMap(({ rotulo, simbolo, x, top, bottom }, uno) => {
    const puesto = reparto?.rotulos[uno];
    if (puesto === undefined) return [];
    const arriba = puesto.abajo
      ? deFormula.height + puesto.renglon * alto + 4
      : -(puesto.renglon + 1) * alto - 2;
    const [desde, hasta] = puesto.abajo
      ? [bottom - deFormula.top + 2, arriba + 3]
      : [arriba + alto - 3, top - deFormula.top - 2];
    return [{ rotulo, simbolo, izquierda: puesto.izquierda, arriba, x: x - caja.left, desde, hasta }];
  });
  const lineas = puestos.filter(({ desde, hasta }) => hasta - desde >= LINEA_MINIMA);

  const escrito = JSON.stringify([reparto?.abajo, reparto?.arriba, puestos]);
  if (escritos.get(figura) === escrito) return null;
  return () => {
    escritos.set(figura, escrito);
    hueco.toggleAttribute('data-puestos', reparto !== null);
    for (const rotulo of rotulos)
      rotulo.toggleAttribute('data-sin-sitio', !puestos.some((puesto) => puesto.rotulo === rotulo));
    // El que no tiene por dónde salir se escribe encima de su tira.
    for (const tira of figura.querySelectorAll<HTMLElement>('.ec-tira'))
      tira.toggleAttribute(
        'data-suelto',
        !puestos.some(({ simbolo }) => simbolo === tira.dataset['simbolo']),
      );
    // El sitio se guardó a ojo al construir. Si hace falta más, se abre ahora.
    lamina.style.setProperty('--piden-abajo', String(reparto?.abajo ?? 0));
    lamina.style.setProperty('--piden-arriba', String(reparto?.arriba ?? 0));
    for (const { rotulo, izquierda, arriba } of puestos) {
      rotulo.style.left = `${izquierda}px`;
      rotulo.style.top = `${arriba}px`;
    }
    for (const linea of hueco.querySelectorAll('.ec-linea')) linea.remove();
    hueco.append(
      ...lineas.map(({ simbolo, x, desde, hasta }) => {
        const linea = document.createElement('span');
        linea.className = 'ec-linea';
        linea.dataset['simbolo'] = simbolo;
        linea.style.left = `${x}px`;
        linea.style.top = `${desde}px`;
        linea.style.height = `${hasta - desde}px`;
        return linea;
      }),
    );
  };
}
