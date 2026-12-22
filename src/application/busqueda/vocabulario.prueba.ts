import { describe, expect, it } from 'vitest';
import { COMO_IGUAL, PARECIDO, crearVocabulario } from './vocabulario.ts';
import type { Candidatas } from './vocabulario.ts';

const FORMAS = [
  'virtual',
  'virtualizacion',
  'table',
  'tabla',
  'tablas',
  'lock',
  'free',
  'io',
  'ptr',
  'puntero',
  'traduccion',
  'transaccion',
  '1978',
  'cache',
  'caches',
];
const vocabulario = crearVocabulario(FORMAS);
/** Las palabras candidatas y cuánto se parecen. */
const ver = (candidatas: Candidatas): Readonly<Record<string, number>> =>
  Object.fromEntries(
    [...candidatas].map(([numero, parecido]) => [FORMAS[numero] ?? '', Number(parecido.toFixed(3))] as const),
  );
const candidatas = (forma: string, abierta: boolean) => ver(vocabulario.leer(forma, abierta).candidatas);

describe('qué palabras del libro puede ser una escrita', () => {
  it('la misma, y con otra terminación', () => {
    expect(candidatas('tabla', false)).toEqual({
      tabla: PARECIDO.igual,
      table: PARECIDO.raiz,
      tablas: PARECIDO.raiz,
    });
  });

  it('mientras se escribe, también las que empiezan así, más cuanto menos falte', () => {
    expect(candidatas('virt', true)).toEqual({ virtual: 0.814, virtualizacion: 0.757 });
    expect(candidatas('virt', false)).toEqual({});
  });

  it('empezar así nunca vale tanto como ser la misma palabra', () => {
    expect(candidatas('traducc', true)['traduccion']).toBeLessThan(COMO_IGUAL);
  });

  it('las que empiezan así no se pasan de largo, ni por delante ni por detrás', () => {
    expect(Object.keys(candidatas('cac', true)).sort()).toEqual(['cache', 'caches']);
    expect(Object.keys(candidatas('v', true)).sort()).toEqual(['virtual', 'virtualizacion']);
    expect(candidatas('zz', true)).toEqual({});
  });
});

describe('las erratas', () => {
  it('una letra cambiada, puesta, quitada o dos intercambiadas', () => {
    for (const errata of ['puntexo', 'puntxero', 'puntro', 'putnero'])
      expect(candidatas(errata, false)).toEqual({ puntero: PARECIDO.errata });
  });

  it('dos, solo desde ocho letras, y valen menos que una', () => {
    expect(candidatas('tranduccion', false)).toEqual({
      traduccion: PARECIDO.errata,
      transaccion: PARECIDO.dosErratas,
    });
    expect(candidatas('pxntxro', false)).toEqual({});
  });

  it('en lo que aún se está escribiendo, desde cuatro letras', () => {
    expect(candidatas('virtaul', true)).toEqual({
      virtual: PARECIDO.errata,
      virtualizacion: PARECIDO.errataEmpezada,
    });
    expect(candidatas('vrit', true)).toEqual({
      virtual: PARECIDO.errataEmpezada,
      virtualizacion: PARECIDO.errataEmpezada,
    });
    expect(candidatas('vri', true)).toEqual({});
  });

  it('no se buscan si la palabra existe, si lleva cifras o si es muy corta', () => {
    expect(candidatas('cache', false)).toEqual({ cache: PARECIDO.igual, caches: PARECIDO.raiz });
    expect(candidatas('1979', false)).toEqual({});
    expect(candidatas('oi', false)).toEqual({});
  });
});

describe('las que en el libro van separadas', () => {
  const partidas = (forma: string) =>
    vocabulario.leer(forma, false).partidas.map((partes) => partes.map((numero) => FORMAS[numero]));
  const abreviaturas = (forma: string, abierta: boolean) =>
    vocabulario.leer(forma, abierta).abreviaturas.map(({ iniciales, resto }) => [iniciales, ver(resto)]);

  it('dos palabras seguidas escritas como una, de dos letras o más cada una', () => {
    expect(partidas('lockfree')).toEqual([['lock', 'free']]);
    expect(partidas('iolock')).toEqual([['io', 'lock']]);
    expect(partidas('lockio')).toEqual([['lock', 'io']]);
    expect(partidas('lockfre')).toEqual([]);
  });

  it('hasta tres iniciales y una palabra de tres letras o más', () => {
    expect(abreviaturas('vptr', false)).toEqual([['v', { ptr: PARECIDO.igual }]]);
    expect(abreviaturas('rbtptr', false)).toEqual([['rbt', { ptr: PARECIDO.igual }]]);
    expect(abreviaturas('rbtsptr', false)).toEqual([]);
    expect(abreviaturas('vio', false)).toEqual([]);
    expect(abreviaturas('v1978', false)).toEqual([]);
  });

  it('la palabra que sigue a las iniciales también puede estar a medias', () => {
    expect(abreviaturas('xvirt', true)).toEqual([['x', { virtual: 0.814, virtualizacion: 0.757 }]]);
    expect(abreviaturas('xvirt', false)).toEqual([]);
  });
});

it('una palabra a medio escribir es corta con una o dos letras', () => {
  expect(vocabulario.leer('io', true).corta).toBe(true);
  expect(vocabulario.leer('ptr', true).corta).toBe(false);
  expect(vocabulario.leer('io', false).corta).toBe(false);
});
