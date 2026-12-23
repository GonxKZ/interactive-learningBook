import { describe, expect, test } from 'vitest';
import type { Forma } from './archivos.ts';
import { hexadecimal } from './memoria.ts';
import { darPaso, enBlanco, pasosDe, trasLosPasos } from './pasos.ts';
import type { Region } from './memoria.ts';

const lineas = (regiones: readonly Region[]): readonly string[] =>
  regiones.map(
    ({ id, desde, hasta, permisos }) => `${id} ${hexadecimal(desde)}-${hexadecimal(hasta)} ${permisos}`,
  );
const hasta = (forma: Forma, id: string): readonly Region[] =>
  trasLosPasos(forma, 0, pasosDe(forma).findIndex((paso) => paso.id === id) + 1);
const una = (regiones: readonly Region[], id: string): string | undefined =>
  lineas(regiones).find((linea) => linea.startsWith(`${id} `));

describe('el principio', () => {
  test('la memoria está vacía, salvo la página que hay en todos los procesos', () => {
    expect(lineas(enBlanco)).toEqual(['vsyscall ffffffffff600000-ffffffffff601000 --x']);
  });
});

describe('los pasos', () => {
  test('primero trabaja execve, después el enlazador dinámico y al final el programa', () => {
    const quienes = pasosDe('dinamico').map(({ quien }) => quien);
    expect(quienes.filter((quien, lugar) => quien !== quienes[lugar - 1])).toEqual([
      'execve',
      'enlazador',
      'programa',
    ]);
  });

  test('un ejecutable estático no tiene enlazador dinámico', () => {
    expect(pasosDe('estatico').some(({ quien }) => quien === 'enlazador')).toBe(false);
    expect(una(trasLosPasos('estatico', 0, 99), 'enlazador-0')).toBeUndefined();
  });

  test('sin RELRO, nadie cierra las tablas del programa', () => {
    const ids = (forma: Forma) => pasosDe(forma).map(({ id }) => id);
    expect(ids('dinamico').filter((id) => !ids('sin-relro').includes(id))).toEqual(['cerrar-programa']);
  });
});

describe('execve', () => {
  test('pone el segmento de datos en dos páginas, aunque sus bytes cabrían en una', () => {
    expect(una(hasta('dinamico', 'segmento-3'), 'programa-3')).toBe(
      'programa-3 555555557000-555555559000 rw-',
    );
  });

  test('lo que no cabe en la última página del archivo es memoria anónima', () => {
    const regiones = hasta('estatico', 'segmento-3');
    expect(una(regiones, 'programa-ceros')).toBe('programa-ceros 004d4000-004da000 rw-');
    expect(regiones.find(({ id }) => id === 'programa-ceros')?.archivo).toBeNull();
  });
});

describe('la biblioteca de C', () => {
  test('se reserva entera y empieza en un múltiplo de 2 MiB', () => {
    expect(una(hasta('dinamico', 'reservar'), 'biblioteca-0')).toBe(
      'biblioteca-0 7ffff7c00000-7ffff7e21000 r--',
    );
  });

  test('cada segmento se pone encima de la reserva, hasta que no queda nada de ella por detrás', () => {
    expect(una(hasta('dinamico', 'encima-1'), 'biblioteca-0-resto')).toBe(
      'biblioteca-0-resto 7ffff7dc0000-7ffff7e21000 r--',
    );
    expect(una(hasta('dinamico', 'encima-ceros'), 'biblioteca-0-resto')).toBeUndefined();
  });
});

describe('cada paso', () => {
  test('dice qué regiones ha tocado y qué llamada ha hecho', () => {
    const regiones = hasta('dinamico', 'pila');
    const [trabajo] = pasosDe('dinamico').filter(({ id }) => id === 'trabajo');
    if (trabajo === undefined) throw new Error('falta el paso');
    expect(darPaso({ forma: 'dinamico', lanzamiento: 0, regiones }, trabajo)).toMatchObject({
      tocadas: ['trabajo'],
      llamada: 'mmap(NULL, 8192, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_ANONYMOUS, -1, 0) = 7ffff7fb6000',
    });
  });

  test('execve no hace llamadas: es una', () => {
    const [primero] = pasosDe('dinamico');
    if (primero === undefined) throw new Error('falta el paso');
    expect(darPaso({ forma: 'dinamico', lanzamiento: 0, regiones: enBlanco }, primero).llamada).toBeNull();
  });
});

describe('un lanzamiento que no existe', () => {
  test('usa las direcciones fijas', () => {
    expect(trasLosPasos('dinamico', 99, 99)).toEqual(trasLosPasos('dinamico', 0, 99));
    expect(trasLosPasos('dinamico', 1, 99)).not.toEqual(trasLosPasos('dinamico', 0, 99));
  });
});
