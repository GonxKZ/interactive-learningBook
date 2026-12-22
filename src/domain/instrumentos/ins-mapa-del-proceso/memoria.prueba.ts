import { describe, expect, test } from 'vitest';
import { buscarHueco, cambiarPermisos, hexadecimal, proyectar, quitar } from './memoria.ts';
import type { Region } from './memoria.ts';

const region = (id: string, desde: number, hasta: number, cambios: Partial<Region> = {}): Region => ({
  id,
  desde,
  hasta,
  permisos: 'r--',
  archivo: null,
  desplazamiento: 0,
  ...cambios,
});
const resumen = (regiones: readonly Region[]): readonly string[] =>
  regiones.map(
    ({ id, desde, hasta, permisos, desplazamiento }) =>
      `${id} ${hexadecimal(desde)}-${hexadecimal(hasta)} ${permisos} ${desplazamiento.toString(16)}`,
  );

describe('hexadecimal', () => {
  test('escribe las direcciones como /proc/self/maps, con ocho cifras por lo menos', () => {
    expect(hexadecimal(0x400000)).toBe('00400000');
    expect(hexadecimal(0x7ffff7c00000)).toBe('7ffff7c00000');
    expect(hexadecimal(0xffffffffff601000)).toBe('ffffffffff601000');
  });
});

describe('proyectar', () => {
  test('pone la región en su sitio y las deja ordenadas', () => {
    const regiones = proyectar([region('b', 0x5000, 0x6000)], region('a', 0x1000, 0x3000));
    expect(resumen(regiones)).toEqual(['a 00001000-00003000 r-- 0', 'b 00005000-00006000 r-- 0']);
  });

  test('en medio de otra, la parte en dos y sigue contando el archivo donde tocaba', () => {
    const entera = region('lib', 0x10000, 0x20000, { archivo: 'biblioteca' });
    const codigo = region('codigo', 0x14000, 0x18000, { permisos: 'r-x', desplazamiento: 0x4000 });
    expect(resumen(proyectar([entera], codigo))).toEqual([
      'lib 00010000-00014000 r-- 0',
      'codigo 00014000-00018000 r-x 4000',
      'lib-resto 00018000-00020000 r-- 8000',
    ]);
  });

  test('si solo sobra el final, el trozo que queda conserva su nombre', () => {
    const resto = region('lib-resto', 0x18000, 0x20000, { archivo: 'biblioteca', desplazamiento: 0x8000 });
    expect(resumen(proyectar([resto], region('datos', 0x18000, 0x1a000)))).toEqual([
      'datos 00018000-0001a000 r-- 0',
      'lib-resto 0001a000-00020000 r-- a000',
    ]);
  });

  test('la memoria anónima no tiene posición en ningún archivo', () => {
    expect(resumen(quitar([region('ceros', 0x1000, 0x9000)], 0x1000, 0x2000))).toEqual([
      'ceros 00002000-00009000 r-- 0',
    ]);
  });
});

describe('quitar', () => {
  test('borra lo que cae entero dentro y no toca lo demás', () => {
    const regiones = [region('a', 0x1000, 0x2000), region('b', 0x2000, 0x4000), region('c', 0x4000, 0x5000)];
    expect(quitar(regiones, 0x2000, 0x4000)).toEqual([regiones[0], regiones[2]]);
  });
});

describe('cambiarPermisos', () => {
  test('cerrar el principio de una región la parte en dos', () => {
    const datos = region('datos', 0x3000, 0x5000, {
      permisos: 'rw-',
      archivo: 'programa',
      desplazamiento: 0x2000,
    });
    expect(resumen(cambiarPermisos([datos], 0x3000, 0x4000, 'r--'))).toEqual([
      'datos-cerrada 00003000-00004000 r-- 2000',
      'datos 00004000-00005000 rw- 3000',
    ]);
  });

  test('cerrarla entera no la parte ni le cambia el nombre', () => {
    const datos = region('datos', 0x3000, 0x4000, { permisos: 'rw-' });
    expect(resumen(cambiarPermisos([datos], 0x3000, 0x4000, 'r--'))).toEqual([
      'datos 00003000-00004000 r-- 0',
    ]);
  });

  test('por el medio salen tres', () => {
    const datos = region('datos', 0x1000, 0x4000, { permisos: 'rw-', archivo: 'programa' });
    expect(resumen(cambiarPermisos([datos], 0x2000, 0x3000, 'r--'))).toEqual([
      'datos 00001000-00002000 rw- 0',
      'datos-cerrada 00002000-00003000 r-- 1000',
      'datos-resto 00003000-00004000 rw- 2000',
    ]);
  });
});

describe('buscarHueco', () => {
  const ocupadas = [region('a', 0x20000, 0x24000), region('b', 0x30000, 0x38000)];

  test('elige el más alto en el que cabe', () => {
    expect(buscarHueco(ocupadas, 0x40000, 0x8000)).toBe(0x38000);
    expect(buscarHueco(ocupadas, 0x40000, 0x9000)).toBe(0x27000);
    expect(buscarHueco(ocupadas, 0x40000, 0xd000)).toBe(0x13000);
  });

  test('con alineación, baja hasta el múltiplo anterior', () => {
    expect(buscarHueco(ocupadas, 0x40000, 0x1000, 0x10000)).toBe(0x10000);
  });

  test('lo que está por encima del tope no le estorba', () => {
    expect(buscarHueco([region('pila', 0x50000, 0x51000)], 0x40000, 0x1000)).toBe(0x3f000);
  });

  test('si no cabe en ningún sitio, no hay hueco', () => {
    expect(buscarHueco(ocupadas, 0x40000, 0x30000)).toBeNull();
  });
});
