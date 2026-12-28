import { expect, test } from 'vitest';
import type { Estado, Pedido } from '#dominio/instrumentos/ins-mapa-de-memoria/estado.ts';
import { mesaDelMapa } from '#dominio/instrumentos/ins-mapa-de-memoria/instrumento.ts';
import { adondeVa, guardadaEn, lineasALaVista, palabrasALaVista, senales } from './reparto.ts';

const { motor } = mesaDelMapa;
const escribir = (direccion: number, valor = 1): Pedido => ({ clase: 'escribir', direccion, valor });
const ejecutar = (direccion: number): Pedido => ({ clase: 'ejecutar', direccion, valor: 0 });
const leer = (direccion: number): Pedido => ({ clase: 'leer', direccion, valor: 0 });

/** El estado al cabo de unos pasos; sin decir cuántos, al final. */
function tras(accesos: readonly Pedido[], pasos = Number.POSITIVE_INFINITY): Estado {
  let estado = motor.iniciar({ accesos, palabras: [{ direccion: 0x20000100, valor: 1 }] });
  for (let dados = 0; dados < pasos; dados++) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

const LOS_CINCO = [
  ejecutar(0x08000100),
  escribir(0x20000000, 42),
  leer(0x20030000),
  escribir(0x40020014, 32),
  ejecutar(0x40020014),
];

test('antes de empezar se ven los cinco accesos y ninguno está en marcha', () => {
  const lineas = lineasALaVista(tras(LOS_CINCO, 0));
  expect(lineas.map(({ pedido }) => pedido)).toEqual(LOS_CINCO);
  expect(lineas.map(({ como }) => como)).toEqual(['espera', 'espera', 'espera', 'espera', 'espera']);
  expect(lineas.some(({ actual }) => actual)).toBe(false);
  expect(adondeVa(tras(LOS_CINCO, 0))).toBeNull();
});

test('cada acceso acabado dice quién ha contestado', () => {
  const lineas = lineasALaVista(tras(LOS_CINCO));
  expect(lineas.map(({ como, dice }) => [como, dice])).toEqual([
    ['bien', 'contesta la flash'],
    ['bien', 'contesta la SRAM'],
    ['mal', 'no contesta nadie'],
    ['bien', 'contesta el puerto A'],
    ['mal', 'ahí no se ejecuta'],
  ]);
  expect(lineas.map(({ actual }) => actual)).toEqual([false, false, false, false, true]);
});

test('al leer se dice lo que hay, si se sabe', () => {
  const dichos = (pedido: Pedido): readonly string[] =>
    lineasALaVista(tras([pedido])).map(({ dice }) => dice);
  expect(dichos(leer(0x20000100))).toEqual(['contesta la SRAM: 1']);
  expect(dichos(leer(0x20000200))).toEqual(['contesta la SRAM: ruido']);
  expect(dichos(leer(0xe000ed08))).toEqual(['contesta el bloque de control']);
});

test('con más accesos de los que caben, el que está en marcha y los que le siguen están a la vista', () => {
  const muchos = Array.from({ length: 9 }, (_, cual) => escribir(0x20000000 + 4 * cual));
  const lugares = (pasos: number): readonly number[] =>
    lineasALaVista(tras(muchos, pasos)).map(({ lugar }) => lugar);
  expect(lugares(0)).toEqual([0, 1, 2, 3, 4]);
  expect(lugares(2 * 2 + 1)).toEqual([2, 3, 4, 5, 6]);
  expect(lugares(2 * 9)).toEqual([4, 5, 6, 7, 8]);
});

test('el camino llega a la región, y si era un alias, sigue hasta su bit', () => {
  const alias = [escribir(0x22002014)];
  const cae = adondeVa(tras(alias, 1));
  expect(cae).toMatchObject({ region: 'sram', como: 'va', hacia: 'sram', bit: null });
  const averiguado = adondeVa(tras(alias, 2));
  expect(averiguado).toMatchObject({ region: 'sram', como: 'va', hacia: 'palabra-20000100/bit-5', bit: 5 });
  expect(averiguado?.x).toBe(cae?.x);
  expect(adondeVa(tras(alias, 3))).toMatchObject({ como: 'bien', hacia: 'palabra-20000100/bit-5', bit: 5 });
  expect(adondeVa(tras([escribir(0x20000100, 32)]))).toMatchObject({
    como: 'bien',
    hacia: 'palabra-20000100',
    bit: null,
  });
  expect(adondeVa(tras([leer(0x20030000)]))).toMatchObject({ como: 'mal', hacia: 'sram', bit: null });
});

test('en el edificio quedan las señales de los accesos anteriores, y la del que falla no tapa a la que acertó', () => {
  expect(senales(tras(LOS_CINCO, 4))).toHaveLength(1);
  const todas = senales(tras([...LOS_CINCO, leer(0)]));
  expect(todas.map(({ region, como }) => [region, como])).toEqual([
    ['codigo', 'bien'],
    ['sram', 'bien'],
    ['sram', 'mal'],
    ['perifericos', 'bien'],
    ['perifericos', 'mal'],
  ]);
  expect(todas[4]?.x).toBeGreaterThan(todas[3]?.x ?? 1);
});

test('quien está llamando se queda a la izquierda de la señal que ya había en esa puerta', () => {
  // El quinto va a ejecutar donde el cuarto ha escrito.
  const estado = tras(LOS_CINCO, 9);
  const anterior = senales(estado).find(({ region }) => region === 'perifericos');
  const ahora = adondeVa(estado);
  expect(ahora).toMatchObject({ region: 'perifericos', como: 'va' });
  expect(ahora?.x).toBeLessThan(anterior?.x ?? 0);
  // Si no había ninguna, llama justo donde cae.
  expect(adondeVa(tras(LOS_CINCO, 7))?.x).toBe(anterior?.x);
});

test('dos accesos iguales dejan una sola señal', () => {
  expect(senales(tras([leer(0x20000100), leer(0x20000100), leer(0)]))).toHaveLength(1);
});

test('se ven las últimas tres palabras que se han tocado, y las demás se guardan en su memoria', () => {
  const estado = tras([
    escribir(0x20000008),
    escribir(0x20000004),
    escribir(0x40020014),
    escribir(0x20000008),
  ]);
  expect(palabrasALaVista(estado).map(({ direccion }) => direccion)).toEqual([
    0x20000004, 0x20000008, 0x40020014,
  ]);
  expect(guardadaEn('palabra-20000100', estado)).toBe('memoria-sram');
  expect(guardadaEn('palabra-20000004', estado)).toBeNull();
  expect(guardadaEn('palabra-20000004/bit-3', estado)).toBe('palabra-20000004');
  expect(guardadaEn('sram', estado)).toBeNull();
});
