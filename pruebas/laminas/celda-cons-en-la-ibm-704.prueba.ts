/**
 * En `lam-celda-cons-en-la-ibm-704`, la palabra grande es bit a bit la celda que dice su rótulo. Y ninguna de las celdas que
 * se usan está también entre las que sobran, menos cuando alguien las devuelve a mano antes de tiempo.
 */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-celda-cons-en-la-ibm-704/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-celda-cons-en-la-ibm-704/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-celda-cons-en-la-ibm-704/montaje.ts';

const estados = [
  ['en reposo', REPOSO] as const,
  ...lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map((_, i) => [`${id} ${String(i + 1)}`, estadoDelPaso(id, i)] as const),
  ),
];
const PRIMERA = 0o77660;

describe.each(estados)('%s', (_, estado) => {
  const { solidos } = montaje(estado);
  const texto = (id: string): string => solidos.find((uno) => uno.id === id)?.impresos?.[0]?.texto ?? '';
  const lleno = (id: string): number => {
    const vaso = solidos.find((uno) => uno.id === id);
    return vaso?.forma === 'vaso' ? (vaso.lleno ?? 0) : Number.NaN;
  };
  const enBits = (campo: string): number =>
    solidos
      .filter(({ id }) => id.startsWith(`bit-${campo}-`))
      .reduce((suma, { id }) => suma * 2 + lleno(id), 0);
  const enOctal = (campo: string): string =>
    solidos.flatMap(({ id }) => (id.startsWith(`cifra-${campo}-`) ? texto(id) : [])).join('');

  it.each([
    ['prefijo', 1],
    ['decremento', 5],
    ['etiqueta', 1],
    ['direccion', 5],
  ])('%s vale lo mismo en los vasos y en las cifras', (campo, cifras) => {
    expect(enOctal(campo)).toHaveLength(cifras);
    expect(enBits(campo)).toBe(Number.parseInt(enOctal(campo), 8));
  });

  it('en la fila, la celda del rótulo pone lo mismo que la palabra grande', () => {
    const suya = String(Number.parseInt(texto('de-quien'), 8) - PRIMERA);
    const [siguiente, atomo] = [enOctal('decremento'), enOctal('direccion')];
    expect(texto(`decremento-${suya}`)).toBe(siguiente === '00000' ? 'NIL' : siguiente);
    expect(texto(`direccion-${suya}`)).toBe(atomo === '00000' ? '' : atomo);
    expect(lleno(`signo-${suya}`)).toBe(lleno('bit-prefijo-0'));
    expect(texto(`cuenta-${suya}`)).toBe(estado.cuentas === undefined ? '' : enOctal('etiqueta'));
  });
});

/** Las celdas a las que se llega siguiendo las dos mitades de cada una. A un ciclo se le da una vuelta. */
function desde({ memoria }: Estado, direcciones: readonly number[]): ReadonlySet<number> {
  const vistas = new Set(direcciones);
  for (const una of vistas) {
    const celda = memoria[una - PRIMERA];
    if (celda !== undefined) vistas.add(celda.decremento).add(celda.direccion);
  }
  return new Set([...vistas].filter((una) => una >= PRIMERA));
}

it('en reposo se llega a las ocho, desde los registros o desde FREE', () => {
  expect(new Set([...desde(REPOSO, REPOSO.base), ...desde(REPOSO, [REPOSO.free])]).size).toBe(8);
});

it('una que se usa solo está entre las que sobran cuando se ha devuelto a mano', () => {
  const lasDos = estados.flatMap(([donde, estado]) => {
    const sobran = desde(estado, [estado.free]);
    return [...desde(estado, estado.base)].some((una) => sobran.has(una)) ? donde : [];
  });
  expect(lasDos).toEqual(['a-mano 2']);
});

// En el segundo paso, a la de B le falta todavía que le resten la que tenía de la de A.
it.each([0, 2])('la cuenta de cada celda son las que la señalan, en el paso %i', (paso) => {
  const { memoria, base, cuentas = [] } = estadoDelPaso('llevar-la-cuenta', paso);
  const enUso = memoria.filter((_, cual) => typeof cuentas[cual] === 'number');
  const quienes = [...base, ...enUso.map(({ decremento }) => decremento)];
  expect(enUso).toHaveLength(paso === 0 ? 4 : 3);
  for (const [cual, cuenta] of cuentas.entries())
    if (cuenta !== null) expect(quienes.filter((una) => una === PRIMERA + cual)).toHaveLength(cuenta);
});
