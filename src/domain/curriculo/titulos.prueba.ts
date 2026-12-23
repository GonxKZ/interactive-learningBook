import { describe, expect, test } from 'vitest';
import { palabrasCorrientes, titulosAjenos } from './titulos.ts';
import type { EnlaceACapitulo } from './titulos.ts';

const CORRIENTES = palabrasCorrientes(['Toca la página.', 'Hay que perfilar con hilos; spectre-v1 no.']);
const TITULOS = new Map([
  ['fallos', { titulo: 'Fallos que no son errores', apartados: ['La primera vez que tocas una página'] }],
  ['salir', { titulo: 'Salir del proceso: avisos y copias', apartados: [] }],
]);

const enlace = (texto: string, resto: Partial<EnlaceACapitulo> = {}): EnlaceACapitulo => ({
  capitulo: 'fallos',
  texto,
  enMitadDeLaFrase: true,
  linea: 7,
  ...resto,
});
const ajenos = (...enlaces: readonly EnlaceACapitulo[]): readonly string[] =>
  titulosAjenos(
    enlaces,
    (id) => TITULOS.get(id) ?? null,
    (palabra) => CORRIENTES.has(palabra),
  ).map(({ texto, titulo, linea }) => `${String(linea)}: ${texto} → ${titulo}`);

describe('titulosAjenos', () => {
  test('señala un título que no es el del capítulo, con el bueno', () => {
    expect(ajenos(enlace('La página que no estaba'))).toEqual([
      '7: La página que no estaba → Fallos que no son errores',
    ]);
    expect(ajenos(enlace('«Hilos»'), enlace('Perfilar'))).toHaveLength(2);
  });

  test.each([
    ['el título', enlace('Fallos que no son errores')],
    ['el título partido en dos líneas y con punto', enlace('Fallos que\n  no son errores.')],
    ['el título hasta sus dos puntos', enlace('Salir del proceso', { capitulo: 'salir' })],
    ['el título de uno de sus apartados', enlace('La primera vez que tocas una página')],
    ['de qué va, en minúscula', enlace('la página que no estaba')],
    ['lo primero de una frase', enlace('La página que no estaba', { enMitadDeLaFrase: false })],
    ['un nombre propio', enlace('Meltdown')],
    ['unas siglas', enlace('TLB')],
    ['un símbolo del código', enlace('MADV_RANDOM')],
    ['un capítulo que no está en el plan', enlace('La página que no estaba', { capitulo: 'otro' })],
    ['un enlace sin texto', enlace('')],
  ])('da por bueno %s', (_, uno) => {
    expect(ajenos(uno)).toEqual([]);
  });
});

test('las palabras corrientes son las que van en minúscula, con sus tildes', () => {
  expect([...palabrasCorrientes(['La Página está en x86, y «él» lo sabe.', 'está'])]).toEqual([
    'está',
    'en',
    'x86',
    'y',
    'él',
    'lo',
    'sabe',
  ]);
});
