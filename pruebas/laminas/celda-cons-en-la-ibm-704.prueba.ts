/** En `lam-celda-cons-en-la-ibm-704`, la palabra grande es la celda de D bit a bit, en todos los pasos. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-celda-cons-en-la-ibm-704/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-celda-cons-en-la-ibm-704/montaje.ts';

const estados = [
  ['en reposo', REPOSO] as const,
  ...lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map((_, i) => [`${id} ${String(i + 1)}`, estadoDelPaso(id, i)] as const),
  ),
];
const DE_LA_CELDA = 3;

describe.each(estados)('%s', (_, estado) => {
  const { solidos } = montaje(estado);
  const texto = (id: string): string => solidos.find((uno) => uno.id === id)?.impresos?.[0]?.texto ?? '';
  const seguidos = (id: string): readonly string[] =>
    solidos.flatMap((uno) => (uno.id.startsWith(`${id}-`) ? [uno.id] : []));
  const enBits = (campo: string): number =>
    solidos.reduce(
      (suma, uno) =>
        uno.forma === 'vaso' && uno.id.startsWith(`bit-${campo}-`) ? suma * 2 + (uno.lleno ?? 0) : suma,
      0,
    );
  const enOctal = (campo: string): string => seguidos(`cifra-${campo}`).map(texto).join('');

  it.each([
    ['prefijo', 1],
    ['decremento', 5],
    ['etiqueta', 1],
    ['direccion', 5],
  ])('%s vale lo mismo en los vasos y en las cifras', (campo, cifras) => {
    expect(enOctal(campo)).toHaveLength(cifras);
    expect(enBits(campo)).toBe(Number.parseInt(enOctal(campo), 8));
  });

  it('en la fila de celdas pone lo mismo', () => {
    const [siguiente, atomo] = [enOctal('decremento'), enOctal('direccion')];
    expect(texto(`decremento-${String(DE_LA_CELDA)}`)).toBe(siguiente === '00000' ? 'NIL' : siguiente);
    expect(texto(`direccion-${String(DE_LA_CELDA)}`)).toBe(atomo === '00000' ? '' : atomo);
  });
});
