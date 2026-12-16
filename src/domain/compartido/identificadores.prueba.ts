import { describe, expect, it } from 'vitest';
import { esCategoriaEpistemica, FICHAS_EPISTEMICAS } from '../epistemologia/categoria.ts';
import {
  esIdCapitulo,
  esIdCarpeta,
  esIdHito,
  esIdLaboratorio,
  esIdMito,
  volumenDe,
} from './identificadores.ts';

describe('identificadores', () => {
  it('un capítulo es volumen del 1 al 8 y dos cifras', () => {
    for (const valido of ['v1-c01', 'v8-c99']) expect(esIdCapitulo(valido)).toBe(true);
    for (const ajeno of ['v0-c01', 'v9-c01', 'v1-c1', 'v1-c001', 'xv1-c01', 'v1-c01x', '']) {
      expect(esIdCapitulo(ajeno)).toBe(false);
    }
  });

  it('laboratorios, mitos y carpetas son listas cerradas', () => {
    expect([esIdLaboratorio('lab12'), esIdLaboratorio('lab13')]).toEqual([true, false]);
    expect([esIdMito(1), esIdMito(21), esIdMito(0), esIdMito(22)]).toEqual([true, true, false, false]);
    expect([esIdCarpeta('00_fuentes_origen'), esIdCarpeta('18_nada')]).toEqual([true, false]);
    expect([esCategoriaEpistemica('abi'), esCategoriaEpistemica('opinion')]).toEqual([true, false]);
  });

  it('un hito necesita algo después del prefijo', () => {
    expect([esIdHito('ms-1936'), esIdHito('ms-'), esIdHito('hito-1936')]).toEqual([true, false, false]);
  });

  it('el volumen se deduce del capítulo', () => {
    expect([volumenDe('v1-c01'), volumenDe('v8-c18')]).toEqual([1, 8]);
    expect(() => {
      Reflect.apply(volumenDe, undefined, ['v9-c01']);
    }).toThrow(/v9-c01/u);
  });

  it('cada clase de verdad explica también lo que no permite concluir', () => {
    for (const ficha of Object.values(FICHAS_EPISTEMICAS)) {
      expect(ficha.significa.length).toBeGreaterThan(40);
      expect(ficha.noSignifica.length).toBeGreaterThan(40);
    }
  });
});
