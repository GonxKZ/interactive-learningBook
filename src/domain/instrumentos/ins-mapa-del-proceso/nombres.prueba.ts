import { describe, expect, test } from 'vitest';
import type { Forma } from './archivos.ts';
import type { Region } from './memoria.ts';
import { DUENOS, duenoDe, grupoDe, nombreDe, pistaDe, porQueNo } from './nombres.ts';
import type { Dueno } from './nombres.ts';
import { pasosDe, trasLosPasos } from './pasos.ts';

const FORMAS: readonly Forma[] = ['dinamico', 'sin-relro', 'estatico'];
const mapa = (forma: Forma = 'dinamico'): readonly Region[] => trasLosPasos(forma, 0, pasosDe(forma).length);
const region = (id: string, forma: Forma = 'dinamico'): Region => {
  const encontrada = mapa(forma).find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna región ${id}`);
  return encontrada;
};

describe('de quién es cada región', () => {
  test.each<[string, Dueno]>([
    ['programa-3-cerrada', 'programa'],
    ['biblioteca-ceros', 'biblioteca'],
    ['trabajo', 'enlazador'],
    ['enlazador-ceros', 'enlazador'],
    ['hilo', 'hilo'],
    ['monton', 'monton'],
    ['pila', 'pila'],
    ['vvar-reloj', 'nucleo'],
    ['vsyscall', 'nucleo'],
  ])('%s', (id, dueno) => {
    expect(duenoDe(id)).toBe(dueno);
  });

  test('las que salen del mismo archivo se nombran juntas, y las tres que presta el núcleo, también', () => {
    const grupos = mapa().map((una) => grupoDe(una));
    expect(new Set(grupos)).toEqual(
      new Set([
        'programa',
        'monton',
        'biblioteca',
        'biblioteca-ceros',
        'hilo',
        'trabajo',
        'prestado',
        'enlazador',
        'enlazador-ceros',
        'pila',
        'vsyscall',
      ]),
    );
  });
});

describe('los nombres', () => {
  test('en cada momento de cada historia, no hay dos iguales', () => {
    for (const forma of FORMAS) {
      for (let pasos = 0; pasos <= pasosDe(forma).length; pasos += 1) {
        const nombres = trasLosPasos(forma, 0, pasos).map(({ id }) => nombreDe(id).nombre);
        expect(new Set(nombres).size).toBe(nombres.length);
      }
    }
  });

  test('dicen de qué parte de qué archivo es', () => {
    expect(nombreDe('biblioteca-1').nombre).toBe('Código de la biblioteca de C');
    expect(nombreDe('programa-3-cerrada').nombre).toBe('Tablas cerradas del ejecutable');
  });
});

describe('las pistas', () => {
  test('hay una para cada región de cada mapa', () => {
    for (const forma of FORMAS)
      for (const una of mapa(forma)) expect(pistaDe(una)).toMatch(/^[A-ZÁÉÍÓÚ0-9].+\.$/u);
  });

  test('cuentan los tamaños que se ven en el mapa', () => {
    expect(pistaDe(region('biblioteca-1'))).toContain('1632 KiB');
    expect(pistaDe(region('biblioteca-ceros'))).toContain('52 KiB');
    expect(pistaDe(region('programa-ceros', 'estatico'))).toContain('24 KiB');
  });
});

describe('por qué no es de quien dices', () => {
  const no = (id: string, dueno: Dueno, forma: Forma = 'dinamico'): string | null =>
    porQueNo(region(id, forma), dueno, forma);

  test('si aciertas, no hay ningún motivo', () => {
    for (const forma of FORMAS)
      for (const una of mapa(forma)) expect(porQueNo(una, duenoDe(una.id), forma)).toBeNull();
  });

  test('si fallas, siempre hay uno', () => {
    for (const forma of FORMAS)
      for (const una of mapa(forma))
        for (const { id } of DUENOS)
          if (id !== duenoDe(una.id)) expect(porQueNo(una, id, forma)).toMatch(/^[A-ZÁÉÍÓÚ].+\.$/u);
  });

  test.each<[string, Dueno, RegExp]>([
    ['programa-1', 'pila', /no sale de ningún archivo/],
    ['vdso', 'monton', /hay que poder escribir/],
    ['hilo', 'pila', /por encima de esta/],
    ['pila', 'monton', /lo primero que hay por encima del ejecutable/],
    ['biblioteca-ceros', 'hilo', /12 KiB.+52 KiB/],
    ['trabajo', 'nucleo', /no se puede escribir, y en esta región sí/],
    ['monton', 'programa', /sale de un archivo/],
    ['biblioteca-1', 'programa', /por debajo del montón/],
    ['enlazador-1', 'biblioteca', /188 KiB/],
    ['programa-1', 'enlazador', /zona de `mmap`/],
    ['biblioteca-0', 'enlazador', /más arriba/],
    ['biblioteca-ceros', 'enlazador', /donde acaban los datos de `libc.so.6`/],
    ['hilo', 'enlazador', /`%fs`/],
    ['vdso', 'enlazador', /archivo/],
    ['pila', 'biblioteca', /archivo/],
  ])('%s no es de «%s»', (id, dueno, motivo) => {
    expect(no(id, dueno)).toMatch(motivo);
  });

  test('en un ejecutable estático no hay ni biblioteca ni enlazador dinámico', () => {
    expect(no('programa-1', 'biblioteca', 'estatico')).toMatch(/estático/);
    expect(no('vdso', 'enlazador', 'estatico')).toMatch(/estático/);
  });

  test('ahí, la memoria del hilo está dentro del montón', () => {
    expect(no('monton', 'hilo', 'estatico')).toMatch(/al principio del montón/);
    expect(no('programa-ceros', 'monton', 'estatico')).toMatch(/justo después/);
  });
});
