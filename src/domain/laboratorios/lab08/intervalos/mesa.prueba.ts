/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { probarDeUnaVez } from '../comun/_pruebas/deUnaVez.ts';
import { mezclar } from '../comun/celdas.ts';
import { lineasTocadas } from '../comun/memoria.ts';
import { rango } from '../comun/numeros.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDeIntervalos } from './mesa.ts';
import { LINEA, construir } from './modelo.ts';
import type { Estrategia, Operacion } from './modelo.ts';
import { planear } from './planes.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeIntervalos)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeIntervalos)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeIntervalos, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeIntervalos)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeIntervalos)).toEqual([]);
  });
});

probarDeUnaVez(mesaDeIntervalos, [
  { tipo: 'preguntar', desde: 3, hasta: 9, cuanto: 0 },
  { tipo: 'preguntar', desde: 3, hasta: 9, cuanto: 0 },
  { tipo: 'anadir', desde: 1, hasta: 16, cuanto: 4 },
  { tipo: 'anadir', desde: 1, hasta: 16, cuanto: -4 },
  { tipo: 'anadir', desde: 7, hasta: 7, cuanto: 1 },
]);

interface Coste {
  readonly lecturas: number;
  readonly lineas: number;
}

/** Lo que cuesta de media cada operación, sobre `n` elementos. */
function deMedia(estrategia: Estrategia, n: number, operaciones: readonly Operacion[]): Coste {
  const estado = construir({ estrategia, inicial: rango(0, n) });
  const accesos = operaciones.map((una) => planear(estado, una).pasos.flatMap((paso) => paso.accesos));
  const entre = (total: number): number => total / operaciones.length;
  return {
    lecturas: entre(accesos.flat().filter(({ tipo }) => tipo === 'lectura').length),
    lineas: entre(accesos.reduce((suma, suyos) => suma + lineasTocadas(suyos, LINEA).length, 0)),
  };
}

const preguntar = (desde: number, hasta: number): Operacion => ({
  tipo: 'preguntar',
  desde,
  hasta,
  cuanto: 0,
});
const cambiar = (elemento: number): Operacion => ({
  tipo: 'anadir',
  desde: elemento,
  hasta: elemento,
  cuanto: 1,
});
/** Parejas de elementos: todas las que hay o, si son demasiadas, unas cuantas al azar. */
const parejas = (n: number): readonly (readonly [number, number])[] =>
  n <= 64
    ? rango(0, n * n).map((orden) => [(orden % n) + 1, Math.floor(orden / n) + 1])
    : rango(0, 1500).map((vez) => [(mezclar(2 * vez) % n) + 1, (mezclar(2 * vez + 1) % n) + 1]);
const tramos = (n: number): readonly Operacion[] =>
  parejas(n).map(([uno, otro]) => preguntar(Math.min(uno, otro), Math.max(uno, otro)));
const cambios = (n: number): readonly Operacion[] => rango(1, n + 1).map(cambiar);
const programaDe = (id: string): readonly Operacion[] =>
  mesaDeIntervalos.escenarios.find((una) => una.id === id)?.configuracion.programa ?? [];

describe('lo que concluyen las escenas vale para algo más que sus números', () => {
  it('sumar los primeros con Fenwick lee una casilla por cada 1 de su número en binario', () => {
    for (const cuantos of rango(1, 257))
      expect(deMedia('fenwick', 256, [preguntar(1, cuantos)]).lecturas).toBe(
        cuantos.toString(2).replaceAll('0', '').length,
      );
  });

  it.each([
    [8, 4],
    [16, 6],
    [32, 8],
    [64, 10],
  ])(
    'el de segmentos con %i elementos no lee más de %i casillas, y las lee sin los dos extremos',
    (n, tope) => {
      const todos = rango(1, n + 1).flatMap((desde) => rango(desde, n + 1).map((hasta) => [desde, hasta]));
      const lecturas = todos.map(
        ([desde = 1, hasta = 1]) => deMedia('segmentos', n, [preguntar(desde, hasta)]).lecturas,
      );
      expect(Math.max(...lecturas)).toBe(tope);
      expect(deMedia('segmentos', n, [preguntar(2, n - 1)]).lecturas).toBe(tope);
    },
  );

  it('con 1024 no pasa de 18', () => {
    expect(deMedia('segmentos', 1024, [preguntar(2, 1023)]).lecturas).toBe(18);
    for (const tramo of tramos(1024))
      expect(deMedia('segmentos', 1024, [tramo]).lecturas).toBeLessThanOrEqual(18);
  });

  it.each([64, 256, 1024])('con %i elementos, el de segmentos lee menos y toca más líneas', (n) => {
    const fenwick = deMedia('fenwick', n, tramos(n));
    const segmentos = deMedia('segmentos', n, tramos(n));
    expect(segmentos.lecturas).toBeLessThan(fenwick.lecturas);
    expect(segmentos.lineas).toBeGreaterThan(fenwick.lineas);
  });

  it.each(['fenwick', 'segmentos'] as const)(
    'las dos preguntas de la escena cuestan lo que la media en %s',
    (de) => {
      const suyas = deMedia(de, 1024, programaDe('fenwick-frente-a-segmentos'));
      const todas = deMedia(de, 1024, tramos(1024));
      expect(Math.abs(suyas.lecturas - todas.lecturas)).toBeLessThan(0.6);
      expect(Math.abs(suyas.lineas - todas.lineas)).toBeLessThan(0.6);
    },
  );

  it('a partes iguales, el array toca menos líneas que Fenwick con 64 números y más con 1024', () => {
    const lineas = (de: Estrategia, n: number): number =>
      deMedia(de, n, tramos(n)).lineas + deMedia(de, n, cambios(n)).lineas;
    expect(lineas('array', 64)).toBeLessThan(lineas('fenwick', 64));
    expect(lineas('array', 1024)).toBeGreaterThan(lineas('fenwick', 1024));
    // Lo que da por hecho la explicación: si solo se pregunta gana Fenwick, y un tramo de mil pisa decenas.
    expect(deMedia('array', 64, tramos(64)).lineas).toBeGreaterThan(
      deMedia('fenwick', 64, tramos(64)).lineas,
    );
    expect(deMedia('array', 1024, tramos(1024)).lineas).toBeGreaterThan(20);
    for (const de of ['array', 'fenwick'] as const) {
      const suyas = deMedia(de, 64, programaDe('cuando-basta-el-array')).lineas;
      expect(Math.abs(suyas - lineas(de, 64) / 2)).toBeLessThan(0.3);
    }
  });
});
