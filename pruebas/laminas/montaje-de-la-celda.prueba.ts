import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-celda-dram/lamina.ts';
import { dosCeldas, PASOS, repartir } from '#contenido/laminas/lam-celda-dram/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados = Object.entries(PASOS).flatMap(([recorrido, pasos]) =>
  pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

describe('el montaje de las dos celdas', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = dosCeldas(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = dosCeldas(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries((lamina.recorridos ?? []).map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it('al abrirse la fila, un 1 deja la línea por encima de la mitad, y un 0, por debajo', () => {
    expect(repartir(1)).toBeCloseTo(0.6);
    expect(repartir(0)).toBeCloseTo(0.4);
    expect(repartir(0.5)).toBe(0.5);
  });

  it('las motas de carga son las mismas dentro que fuera, y así viajan', () => {
    const motas = estados.map(({ estado }) =>
      dosCeldas(estado)
        .solidos.map(({ id }) => id)
        .filter((id) => id.startsWith('mota-')),
    );
    expect(new Set(motas.map(String)).size).toBe(1);
  });
});
