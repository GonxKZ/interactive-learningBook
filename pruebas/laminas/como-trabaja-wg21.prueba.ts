/** Los votos que hay en la mesa y los que se leen en el paso están escritos en dos sitios, y tienen que ser los mismos. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-como-trabaja-wg21/lamina.ts';
import { estadoDelPaso, montaje } from '#contenido/laminas/lam-como-trabaja-wg21/montaje.ts';

const CON_LETRAS: Readonly<Record<number, string>> = {
  1: 'uno',
  2: 'dos',
  4: 'cuatro',
  6: 'seis',
  8: 'ocho',
  15: 'quince',
};
const loDice = (texto: string, cuantos: number): boolean =>
  (texto.toLowerCase().match(/\p{L}+|\d+/gu) ?? []).some(
    (palabra) => palabra === String(cuantos) || palabra === CON_LETRAS[cuantos],
  );

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ texto }, i) => ({
    donde: `${id} ${String(i + 1)}`,
    texto,
    estado: estadoDelPaso(id, i),
    antes: i === 0 ? undefined : estadoDelPaso(id, i - 1),
  })),
);

describe('las votaciones del comité', () => {
  const votaciones = PASOS.flatMap(({ donde, texto, estado: { votos }, antes }) =>
    votos === undefined || JSON.stringify(votos) === JSON.stringify(antes?.votos)
      ? []
      : [{ donde, texto, ...votos }],
  );

  it('hay unas cuantas', () => {
    expect(votaciones.length).toBeGreaterThan(5);
  });

  it.each(votaciones)('en $donde se lee que salen $si a $no', ({ texto, si, no }) => {
    expect([si, no].filter((cuantos) => !loDice(texto, cuantos))).toEqual([]);
  });

  it('el sí y el no de los países se distinguen, porque ninguno lleva luz', () => {
    for (const { donde, estado } of PASOS) {
      const { si = 0, no = 0 } = estado.paises ?? {};
      const deLosPaises = montaje(estado).solidos.filter(({ id }) => id.startsWith('pais-'));
      const de = (material: string): number => deLosPaises.filter((uno) => uno.material === material).length;
      expect([de('laca'), de('aluminio')], donde).toEqual([si, no]);
      expect(
        deLosPaises.filter(({ luz = 0 }) => luz > 0),
        donde,
      ).toEqual([]);
    }
  });
});
