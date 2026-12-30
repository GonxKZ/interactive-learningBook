import { describe, expect, it } from 'vitest';
import { PASOS, repartir } from '#contenido/laminas/lam-celda-dram/casos.ts';
import lamina from '#contenido/laminas/lam-celda-dram/lamina.ts';
import { montaje } from '#contenido/laminas/lam-celda-dram/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados = Object.entries(PASOS).flatMap(([recorrido, pasos]) =>
  pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

describe('el montaje de las dos celdas', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it('al abrirse la fila, un 1 deja la línea por encima de la mitad, y un 0, por debajo', () => {
    expect(repartir(1)).toBeCloseTo(0.6);
    expect(repartir(0)).toBeCloseTo(0.4);
    expect(repartir(0.5)).toBeCloseTo(0.5);
  });

  it('cada paso dice las tensiones que hay en el dibujo', () => {
    const enVoltios = (tension: number): string =>
      new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        1.5 * tension,
      );
    const mal = lamina.recorridos.flatMap(({ id, pasos }) =>
      pasos.flatMap(({ texto }, paso) => {
        const antes = estados.filter(({ donde }) => donde.startsWith(`${id}, `)).slice(0, paso + 1);
        const seVen = new Set(
          antes.flatMap(({ estado: { carga, bit, seis } }, i) => {
            const perdida = Math.abs((antes[i - 1]?.estado.carga ?? carga) - carga);
            // La última es lo que mueve la línea una celda llena, con la que se compara lo demás.
            return [carga, bit, Math.abs(bit - 0.5), perdida, ...seis.anillo, repartir(1) - 0.5].map(
              enVoltios,
            );
          }),
        );
        return Array.from(texto.matchAll(/\b\d,\d\d\b/gu), ([cifra]) => cifra)
          .filter((cifra) => !seVen.has(cifra))
          .map((cifra) => `${id}, paso ${String(paso + 1)}: ${cifra}`);
      }),
    );
    expect(mal).toEqual([]);
  });

  it('las motas de carga son las mismas dentro que fuera, y así viajan', () => {
    const motas = estados.map(({ estado }) =>
      montaje(estado)
        .solidos.map(({ id }) => id)
        .filter((id) => id.startsWith('mota-')),
    );
    expect(new Set(motas.map(String)).size).toBe(1);
  });
});
