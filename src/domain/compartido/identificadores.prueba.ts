import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  esIdCarpeta,
  esIdHito,
  esIdInstrumento,
  esIdLaboratorio,
  esIdMesa,
  esIdMito,
  esNombreEstable,
} from './identificadores.ts';

describe('identificadores', () => {
  it('un nombre estable son palabras en minúsculas y sin tildes, unidas por un guion', () => {
    for (const valido of ['tlb', 'memoria-virtual', 'de-cpp20-a-cpp23', 'v2']) {
      expect(esNombreEstable(valido)).toBe(true);
    }
    for (const ajeno of [
      '',
      'TLB',
      'línea',
      'a b',
      'a_b',
      'a/b',
      'a#b',
      '-a',
      'a-',
      'a--b',
      '2a',
      ' a',
      'a ',
    ]) {
      expect(esNombreEstable(ajeno)).toBe(false);
    }
  });

  test.prop([fc.array(fc.stringMatching(/^[a-z][a-z0-9]{0,6}$/u), { minLength: 1, maxLength: 6 })])(
    'unir palabras con guiones da siempre un nombre estable',
    (palabras) => {
      expect(esNombreEstable(palabras.join('-'))).toBe(true);
    },
  );

  it('laboratorios, mitos y carpetas son listas cerradas', () => {
    expect([esIdLaboratorio('lab12'), esIdLaboratorio('lab13')]).toEqual([true, false]);
    expect([esIdMito(1), esIdMito(21), esIdMito(0), esIdMito(22)]).toEqual([true, true, false, false]);
    expect([esIdCarpeta('00_fuentes_origen'), esIdCarpeta('18_nada')]).toEqual([true, false]);
  });

  it('un hito necesita algo después del prefijo', () => {
    expect([esIdHito('ms-1936'), esIdHito('ms-'), esIdHito('hito-1936')]).toEqual([true, false, false]);
  });

  it('una mesa es un laboratorio y un nombre estable, separados por una barra', () => {
    expect(['lab02/cache', 'lab12/bancos-de-memoria'].map(esIdMesa)).toEqual([true, true]);
    expect(
      [
        'lab02',
        'lab02/',
        'lab13/cache',
        'lab021',
        'lab02cache',
        'lab02/Cache',
        'lab02/a/b',
        '/cache',
        'x/lab02/a',
      ].map(esIdMesa),
    ).toEqual([false, false, false, false, false, false, false, false, false]);
  });

  it('un instrumento es un nombre estable que empieza por «ins-»', () => {
    expect(['ins-semaforo', 'ins-reloj-de-arena'].map(esIdInstrumento)).toEqual([true, true]);
    expect(['ins-', 'ins-Semaforo', 'semaforo', 'ins--a', 'lab02/ins-a'].map(esIdInstrumento)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});
