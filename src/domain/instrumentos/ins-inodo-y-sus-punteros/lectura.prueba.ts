import { describe, expect, test } from 'vitest';
import { iniciar, paradas, reducir, siguiente } from './lectura.ts';
import type { Estado } from './lectura.ts';

const GIB = 1024 ** 3;
const grande = { bytesPorBloque: 4096, tamano: GIB, posicion: 500_000_000 } as const;

function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  while (siguiente(actual) !== null) actual = reducir(actual, { tipo: 'avanzar' }).estado;
  return actual;
}

describe('las paradas hasta un byte', () => {
  test('uno de los primeros doce trozos se alcanza desde el inodo', () => {
    expect(paradas(iniciar({ bytesPorBloque: 4096, tamano: 49_152, posicion: 49_151 }))).toEqual([
      { bloque: 'trozo-11', puntero: 11, desde: 'inodo' },
    ]);
  });

  test('el trozo 12 pasa por el bloque indirecto', () => {
    expect(paradas(iniciar({ bytesPorBloque: 4096, tamano: 66_894, posicion: 50_000 }))).toEqual([
      { bloque: 'indirecto', puntero: 12, desde: 'inodo' },
      { bloque: 'trozo-12', puntero: 0, desde: 'indirecto' },
    ]);
  });

  test('el byte 500 millones pasa por dos bloques de punteros', () => {
    // 500 000 000 / 4096 = 122 070; 122 070 − 1036 = 121 034 = 118 · 1024 + 202.
    expect(paradas(iniciar(grande))).toEqual([
      { bloque: 'doble', puntero: 13, desde: 'inodo' },
      { bloque: 'doble-118', puntero: 118, desde: 'doble' },
      { bloque: 'trozo-122070', puntero: 202, desde: 'doble-118' },
    ]);
  });

  test('con el triple son tres bloques de punteros y el de datos', () => {
    const estado = iniciar({ bytesPorBloque: 1024, tamano: GIB, posicion: GIB - 1 });
    expect(paradas(estado).map(({ bloque }) => bloque)).toEqual([
      'triple',
      'triple-14',
      'triple-14-254',
      'trozo-1048575',
    ]);
  });

  test('sin nada pedido, o más allá del final, no hay paradas', () => {
    expect(paradas(iniciar({ ...grande, posicion: null }))).toEqual([]);
    expect(paradas(iniciar({ ...grande, posicion: GIB }))).toEqual([]);
  });
});

describe('leer', () => {
  test('cada paso trae un bloque', () => {
    const uno = reducir(iniciar(grande), { tipo: 'avanzar' });
    expect(uno.estado).toMatchObject({ hechas: 1, lecturas: 1, enMemoria: ['doble'] });
    expect(uno.sucesos).toEqual([
      { tipo: 'sigue-puntero', bloque: 'doble', puntero: 13, desde: 'inodo', delDisco: true },
    ]);
    const final = hastaElFinal(uno.estado);
    expect(final).toMatchObject({ hechas: 3, lecturas: 3 });
    expect(reducir(reducir(uno.estado, { tipo: 'avanzar' }).estado, { tipo: 'avanzar' }).sucesos).toEqual([
      { tipo: 'sigue-puntero', bloque: 'trozo-122070', puntero: 202, desde: 'doble-118', delDisco: true },
      { tipo: 'llega', posicion: 500_000_000, trozo: 122_070, resto: 1280, lecturas: 3 },
    ]);
  });

  test('el trozo de al lado cuesta una lectura y el mismo trozo ninguna', () => {
    const leido = hastaElFinal(iniciar(grande));
    const alLado = reducir(leido, { tipo: 'pedir', posicion: 500_004_096 });
    expect(alLado.sucesos).toEqual([{ tipo: 'pide', posicion: 500_004_096, trozo: 122_071 }]);
    expect(alLado.estado).toMatchObject({ hechas: 0, lecturas: 0, posicion: 500_004_096 });
    expect(hastaElFinal(alLado.estado).lecturas).toBe(1);
    expect(hastaElFinal(reducir(leido, { tipo: 'pedir', posicion: 500_000_001 }).estado).lecturas).toBe(0);
  });

  test('pedir más allá del final no lee nada', () => {
    const { estado, sucesos } = reducir(iniciar(grande), { tipo: 'pedir', posicion: GIB });
    expect(sucesos).toEqual([{ tipo: 'fin-del-archivo', posicion: GIB, tamano: GIB }]);
    expect(siguiente(estado)).toBeNull();
  });

  test.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('la posición %s no vale', (posicion) => {
    const inicio = iniciar(grande);
    const { estado, sucesos } = reducir(inicio, { tipo: 'pedir', posicion });
    expect(estado).toBe(inicio);
    expect(sucesos).toEqual([{ tipo: 'no-vale', que: 'posicion' }]);
  });

  test('avanzar sin nada pendiente lo dice', () => {
    const final = hastaElFinal(iniciar(grande));
    const { estado, sucesos } = reducir(final, { tipo: 'avanzar' });
    expect(estado).toBe(final);
    expect(sucesos).toEqual([{ tipo: 'nada-que-leer' }]);
  });
});

describe('cambiar el archivo', () => {
  test('al crecer un byte más allá del bloque 12 gasta dos bloques más', () => {
    const lleno = iniciar({ bytesPorBloque: 4096, tamano: 49_152, posicion: null });
    const { estado, sucesos } = reducir(lleno, { tipo: 'cambiar-tamano', tamano: 49_153 });
    expect(estado.tamano).toBe(49_153);
    expect(sucesos).toEqual([
      {
        tipo: 'cambia-tamano',
        antes: { datos: 12, punteros: 0 },
        ahora: { datos: 13, punteros: 1 },
        tamano: 49_153,
      },
    ]);
  });

  test('al cambiar de tamaño se empieza de cero', () => {
    const leido = hastaElFinal(iniciar(grande));
    const { estado } = reducir(leido, { tipo: 'cambiar-tamano', tamano: 10 });
    expect(estado).toMatchObject({ enMemoria: [], hechas: 0, lecturas: 0, posicion: null });
  });

  test('el más grande cabe y uno más no', () => {
    const inicio = iniciar(grande);
    const mayor = 4_402_345_721_856;
    expect(reducir(inicio, { tipo: 'cambiar-tamano', tamano: mayor }).estado.tamano).toBe(mayor);
    const pasado = reducir(inicio, { tipo: 'cambiar-tamano', tamano: mayor + 1 });
    expect(pasado.estado).toBe(inicio);
    expect(pasado.sucesos).toEqual([{ tipo: 'no-cabe', tamano: mayor + 1, mayor }]);
  });

  test.each([-1, 1.5])('el tamaño %s no vale', (tamano) => {
    const inicio = iniciar(grande);
    const { estado, sucesos } = reducir(inicio, { tipo: 'cambiar-tamano', tamano });
    expect(estado).toBe(inicio);
    expect(sucesos).toEqual([{ tipo: 'no-vale', que: 'tamano' }]);
  });
});

test('vaciar la memoria obliga a volver a leerlo todo', () => {
  const leido = hastaElFinal(iniciar(grande));
  const { estado, sucesos } = reducir(leido, { tipo: 'olvidar' });
  expect(sucesos).toEqual([{ tipo: 'olvida', bloques: 3 }]);
  expect(hastaElFinal(reducir(estado, { tipo: 'pedir', posicion: 500_000_000 }).estado).lecturas).toBe(3);
  expect(reducir(estado, { tipo: 'olvidar' }).estado).toBe(estado);
});
