/** Con el tamaño del capítulo, lo mismo que imprime `subconjuntos.py`, y lo que dice la solución del ejercicio. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cargaDe, losDe, repartir, sumaDe } from '#dominio/instrumentos/ins-subconjuntos/reparto.ts';
import type { Manera, Plan } from '#dominio/instrumentos/ins-subconjuntos/reparto.ts';

const RESULTADOS = readFileSync(
  'ejemplos/repartir-carga-y-maquinas/subconjuntos/resultados.json',
  'utf8',
).replaceAll('\\n', '\n');
const CAPITULO = readFileSync('contenido/v7/repartir-carga-y-maquinas.mdx', 'utf8');

const plan = (manera: Manera, cuantos: number): Plan => ({ manera, servidores: 300, cuantos });
/** El que menos clientes tiene y el que más. */
function extremos(uno: Plan, clientes: number): readonly [number, number] {
  const tienen = cargaDe(repartir(uno, clientes), uno, 0).map((suyos) => suyos.length);
  return [Math.min(...tienen), Math.max(...tienen)];
}

describe('cuántos clientes le tocan a cada servidor', () => {
  const filas = [
    ...RESULTADOS.matchAll(/(\d+) cada uno, (al azar|por rondas) +\d+ +(\d+) +\d+ % +(\d+) +\d+ %/gu),
  ];
  it('están todas las filas', () => {
    expect(filas).toHaveLength(6);
  });
  it.each(
    filas.map(([, cuantos, como, menos, mas]) => ({
      cuantos: Number(cuantos),
      como,
      menos: Number(menos),
      mas: Number(mas),
    })),
  )('$cuantos cada uno, $como', ({ cuantos, como, menos, mas }) => {
    const [suyoMenos, suyoMas] = extremos(plan(como === 'al azar' ? 'azar' : 'rondas', cuantos), 300);
    if (como === 'por rondas') expect([suyoMenos, suyoMas]).toEqual([menos, mas]);
    // Con otra baraja no salen los mismos, y se quedan cerca.
    else {
      expect(Math.abs(suyoMenos - menos)).toBeLessThanOrEqual(Math.max(2, 0.05 * cuantos));
      expect(Math.abs(suyoMas - mas)).toBeLessThanOrEqual(Math.max(4, 0.05 * cuantos));
    }
  });
});

it('lo que recibe el que más cuando se apagan en orden', () => {
  const filas = [...RESULTADOS.matchAll(/^(ninguno|el 0|del 0 al (\d)) +([\d.]+) +([\d.]+)$/gmu)];
  expect(filas).toHaveLength(4);
  for (const [, cuales, ultimo, sinBarajar, barajando] of filas) {
    const apagados = cuales === 'ninguno' ? 0 : Number(ultimo ?? 0) + 1;
    const elQueMas = (manera: Manera): number => {
      const uno = plan(manera, 10);
      return Math.max(...cargaDe(repartir(uno, 300), uno, apagados).map(sumaDe));
    };
    expect(elQueMas('orden').toFixed(2)).toBe(sinBarajar);
    expect(Math.abs(elQueMas('rondas') - Number(barajando))).toBeLessThan(0.05);
  }
});

describe('el ejercicio de los 45 clientes', () => {
  const suyo: Plan = { manera: 'rondas', servidores: 120, cuantos: 20 };
  it('a cada servidor le tocan siete, y a sesenta, ocho', () => {
    expect(CAPITULO).toContain('A cada servidor le tocan siete, y a los sesenta que salen');
    const tienen = cargaDe(repartir(suyo, 45), suyo, 0).map((suyos) => suyos.length);
    expect(tienen.filter((cuantos) => cuantos === 7)).toHaveLength(60);
    expect(tienen.filter((cuantos) => cuantos === 8)).toHaveLength(60);
  });
  it('contando desde 1, dentro de una ronda no se repite ningún servidor', () => {
    const corridos = Array.from({ length: 45 }, (_, cliente) => {
      const antes = new Set(losDe(suyo, cliente));
      return losDe(suyo, cliente + 1).filter((servidor) => antes.has(servidor)).length;
    });
    expect(corridos.filter((repetidos, cliente) => cliente % 6 !== 5 && repetidos > 0)).toEqual([]);
  });
});
