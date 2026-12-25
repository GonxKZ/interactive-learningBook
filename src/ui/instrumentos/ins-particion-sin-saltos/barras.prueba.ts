import { expect, test } from 'vitest';
import { mesaDeLaParticion } from '#dominio/instrumentos/ins-particion-sin-saltos/instrumento.ts';
import { DEL_CAPITULO } from '#dominio/instrumentos/ins-particion-sin-saltos/lista.ts';
import type { Manera } from '#dominio/instrumentos/ins-particion-sin-saltos/lista.ts';
import { cambiadas, comoVa, dedosDe } from './barras.ts';

const { motor } = mesaDeLaParticion;

function tras(manera: Manera, pivote: number, pasos: number) {
  let estado = motor.iniciar({ manera, numeros: DEL_CAPITULO, orden: 'como-viene', pivote });
  let sucesos: ReturnType<typeof motor.reducir>['sucesos'] = [];
  for (let paso = 0; paso < pasos; paso++) ({ estado, sucesos } = motor.reducir(estado, { tipo: 'paso' }));
  return { estado, sucesos };
}

test('lo mirado se reparte en menores y mayores, y lo demás está por mirar', () => {
  const { estado } = tras('con-salto', 30, 4);
  // 7 12 | 60 31 | 45 28 50 3 40 18 22 30
  expect(estado.numeros.map((_, lugar) => comoVa(estado, lugar)).slice(0, 5)).toEqual([
    ...['menor', 'menor', 'mayor', 'mayor', 'por-mirar'],
  ]);
  expect(comoVa(estado, 11)).toBe('pivote');
  expect(dedosDe(estado)).toEqual([2, 4]);
});

test('en Hoare se mira desde las dos puntas', () => {
  const { estado, sucesos } = tras('hoare', 28, 1);
  // 22 | 7 60 12 45 28 50 3 40 18 | 31 30
  expect(comoVa(estado, 0)).toBe('menor');
  expect(comoVa(estado, 1)).toBe('por-mirar');
  expect(comoVa(estado, 10)).toBe('mayor');
  expect(cambiadas(estado, sucesos)).toEqual([0, 10]);
  expect(dedosDe(tras('hoare', 28, 0).estado)).toEqual([]);
});

test('se sabe qué dos se han cambiado, y si uno se cambió consigo mismo, ninguno', () => {
  const segundo = tras('con-salto', 30, 2);
  expect(cambiadas(segundo.estado, segundo.sucesos)).toEqual([0, 1]);
  const primero = tras('sin-salto', 30, 1);
  expect(cambiadas(primero.estado, primero.sucesos)).toBeNull();
  const ultimo = tras('con-salto', 30, 12);
  expect(cambiadas(ultimo.estado, ultimo.sucesos)).toEqual([6, 11]);
  expect(dedosDe(ultimo.estado)).toEqual([]);
  expect(ultimo.estado.numeros.map((_, lugar) => comoVa(ultimo.estado, lugar))).not.toContain('por-mirar');
  expect(cambiadas(tras('con-salto', 30, 0).estado, [])).toBeNull();
});
