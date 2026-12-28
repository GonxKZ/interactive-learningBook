/** Las fichas de `lam-familia-lisp-con-cuatro-fechas` son las fechas que da la lámina, y están en su año. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-familia-lisp-con-cuatro-fechas/lamina.ts';
import { montaje, REPOSO } from '#contenido/laminas/lam-familia-lisp-con-cuatro-fechas/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
/** Lo que lleva escrito, esté impreso en una caja o en un recorte de papel. */
const escritoEn = (uno: Solido): string =>
  ((uno.forma === 'hoja' ? uno.hoja.impresos : uno.impresos) ?? []).map(({ texto }) => texto).join(' ');
const ANO = /\b19\d\d\b/u;
/** Lo que se nombra en la ficha de cada una, en el mismo orden. Sin año justo, nada. */
const anosDe = (id: string): readonly (number | null)[] =>
  (lamina.piezas.find((pieza) => pieza.id === id)?.cifras ?? []).map(({ valor }) => {
    const ano = ANO.exec(valor)?.[0];
    return ano === undefined ? null : Number(ano);
  });
const dosCifras = (ano: number | null): string => (ano === null ? '' : String(ano % 100));

/** Cuánto mide un año sobre la hoja, y dónde cae el 1955. */
const rayaDe = (ano: number): number =>
  solidos.find(({ id }) => id === `raya-${String(ano)}`)?.en[0] ?? Number.NaN;
const PASO = (rayaDe(1990) - rayaDe(1955)) / 35;
const anoEn = (x: number): number => 1955 + (x - rayaDe(1955)) / PASO;

describe.each(lamina.piezas.map(({ id }) => [id]))('%s', (id) => {
  const fichas = solidos.filter((uno) => uno.id.startsWith(`fecha-${id}-`));
  const escritas = fichas.map((uno) => ({ pone: escritoEn(uno), ano: anoEn(uno.en[0]) }));

  it('lleva las fechas de su ficha', () => {
    // Interlisp solo tiene el año en que cambió de nombre, y va escrito en la tira.
    const enLaTira = solidos.filter((uno) => uno.id === `tira-${id}`).map(escritoEn);
    const puestas = [...enLaTira, ...escritas.map(({ pone }) => pone)];
    const esperadas = anosDe(id).map(dosCifras);
    // En Scheme, lo que se pensó y lo que se hizo son de la misma fecha, y la de abajo no lleva número.
    expect(puestas.filter((pone) => pone !== '').sort()).toEqual(
      esperadas.filter((pone) => pone !== '').sort(),
    );
  });

  it('cada una está a menos de un año de la suya, o encima de lo que dura', () => {
    const dura = solidos
      .filter((uno) => uno.id.startsWith(`dura-${id}-`))
      .flatMap((uno) =>
        uno.forma === 'caja'
          ? [[anoEn(uno.en[0] - uno.mide[0] / 2), anoEn(uno.en[0] + uno.mide[0] / 2)] as const]
          : [],
      );
    for (const { pone, ano } of escritas.filter(({ pone: algo }) => algo !== '')) {
      const suyo = 1900 + Number(pone);
      const encima = dura.some(
        ([desde, hasta]) => Math.abs(desde - suyo) < 0.1 && ano >= desde && ano <= hasta,
      );
      expect(encima || (ano > suyo - 1 && ano < suyo + 2), `${pone} en ${ano.toFixed(1)}`).toBe(true);
    }
  });
});
