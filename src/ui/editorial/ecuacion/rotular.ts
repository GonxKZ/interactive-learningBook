/** Escribe el nombre de cada símbolo junto a la fórmula, con una línea que baja o sube hasta él. */
import { repartirRotulos } from '#dominio/explicaciones/formula/rotulos.ts';

/** Más corta, la línea no lleva a ningún sitio: es un punto junto al nombre, y se lee como un apóstrofo. */
const LINEA_MINIMA = 5;

const corta = (uno: DOMRect, x: number): boolean => uno.left - 1 < x && x < uno.right + 1;

export function rotular(figura: HTMLElement): void {
  const lamina = figura.querySelector<HTMLElement>('[data-lamina]');
  const formula = figura.querySelector<HTMLElement>('[data-formula]');
  const hueco = figura.querySelector<HTMLElement>('[data-rotulos]');
  if (lamina === null || formula === null || hueco === null) return;
  const caja = lamina.getBoundingClientRect();
  const deFormula = formula.getBoundingClientRect();
  const nombres = new Map(
    [...figura.querySelectorAll<HTMLElement>('[data-nombre]')].map((fila) => [
      fila.dataset['simbolo'] ?? '',
      fila.querySelector('.ec-nombre'),
    ]),
  );
  /** Lo que una línea no puede atravesar: las letras y las rayas de las fracciones. */
  const obstaculos = [...formula.querySelectorAll<HTMLElement>('.katex-html *')]
    .filter(
      (pieza) => pieza.childElementCount === 0 && (pieza.textContent !== '' || pieza.matches('.frac-line')),
    )
    .map((pieza) => pieza.getBoundingClientRect())
    .filter(({ width }) => width > 0);

  const sitios = [...nombres].flatMap(([simbolo, nombre]) => {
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
    return vez === undefined ? [] : [{ simbolo, nombre, ...vez }];
  });
  sitios.sort((uno, otro) => uno.x - otro.x);

  const rotulos = sitios.map(({ simbolo, nombre }) => {
    const rotulo = document.createElement('span');
    rotulo.className = 'ec-rotulo';
    rotulo.dataset['simbolo'] = simbolo;
    // Con sus marcas: un nombre puede llevar código.
    rotulo.append(...(nombre?.cloneNode(true).childNodes ?? []));
    return rotulo;
  });
  hueco.replaceChildren(...rotulos);
  const reparto = repartirRotulos(
    sitios.map(({ x, abajo, arriba }, uno) => ({
      x: x - caja.left,
      ancho: rotulos[uno]?.offsetWidth ?? 0,
      abajo,
      arriba,
    })),
    caja.width,
  );
  // El que no tiene por dónde salir se escribe encima de su tira.
  for (const tira of figura.querySelectorAll<HTMLElement>('.ec-tira'))
    tira.toggleAttribute(
      'data-suelto',
      reparto === null || !sitios.some(({ simbolo }) => simbolo === tira.dataset['simbolo']),
    );
  if (reparto === null) {
    hueco.replaceChildren();
    return;
  }
  // El sitio se guardó a ojo al construir. Si hacía falta más, se abre ahora.
  for (const [lado, hacen] of [
    ['--filas-abajo', reparto.abajo],
    ['--filas-arriba', reparto.arriba],
  ] as const) {
    lamina.style.removeProperty(lado);
    if (hacen > Number(getComputedStyle(lamina).getPropertyValue(lado)))
      lamina.style.setProperty(lado, String(hacen));
  }
  const [techo, suelo] = [formula.offsetTop, formula.offsetTop + formula.offsetHeight];
  const alto = rotulos[0]?.offsetHeight ?? 0;
  sitios.forEach(({ simbolo, x, top, bottom }, uno) => {
    const [rotulo, puesto] = [rotulos[uno], reparto.rotulos[uno]];
    if (rotulo === undefined || puesto === undefined) return;
    const arriba = puesto.abajo ? suelo + puesto.renglon * alto + 4 : techo - (puesto.renglon + 1) * alto - 2;
    rotulo.style.left = `${puesto.izquierda}px`;
    rotulo.style.top = `${arriba}px`;
    const [desde, hasta] = puesto.abajo
      ? [techo + bottom - deFormula.top + 2, arriba + 3]
      : [arriba + alto - 3, techo + top - deFormula.top - 2];
    if (hasta - desde < LINEA_MINIMA) return;
    const linea = document.createElement('span');
    linea.className = 'ec-linea';
    linea.dataset['simbolo'] = simbolo;
    linea.style.left = `${x - caja.left}px`;
    linea.style.top = `${desde}px`;
    linea.style.height = `${hasta - desde}px`;
    hueco.append(linea);
  });
}
