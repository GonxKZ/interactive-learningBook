import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Anatomia, Pieza } from '#dominio/anatomia/anatomia.ts';
import { aspectoDe } from '#dominio/anatomia/aspecto.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import { EXPLORACION_INICIAL, explorar } from '#dominio/anatomia/exploracion.ts';
import type { Gesto } from '#dominio/anatomia/exploracion.ts';
import { decirConsecuencias, decirEstado } from './decir.ts';

const pieza = (id: string, nombre: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
});
const replica = (hacia: string) =>
  ({
    tipo: 'necesita',
    desde: 'lider',
    hacia,
    explicacion: 'e',
    quorum: { grupo: 'réplicas', minimo: 2 },
  }) as const;

const anatomia: Anatomia = {
  piezas: [
    pieza('lider', 'Líder'),
    pieza('a', 'Réplica A'),
    pieza('b', 'Réplica B'),
    pieza('c', 'Réplica C'),
    pieza('disco', 'Disco', 'a'),
    pieza('cliente', 'Cliente'),
    pieza('sola', 'Sola'),
  ],
  relaciones: [
    replica('a'),
    replica('b'),
    replica('c'),
    { tipo: 'necesita', desde: 'cliente', hacia: 'lider', explicacion: 'Le manda las escrituras.' },
    { tipo: 'copia', desde: 'cliente', hacia: 'x', enLamina: 'lam-otra', explicacion: 'e' },
  ],
  recorridos: [],
};
const indice = indexarAnatomia(anatomia);
const tras = (...gestos: readonly Gesto[]): Aspecto =>
  aspectoDe(
    gestos.reduce((estado, gesto) => explorar(estado, gesto, anatomia, indice), EXPLORACION_INICIAL),
    anatomia,
    indice,
  );
const decir = (...gestos: readonly Gesto[]): string => decirEstado(tras(...gestos), anatomia, indice);

describe('lo que se ve, dicho con palabras', () => {
  it('sin nada señalado no dice nada', () => {
    expect(decir()).toBe('');
  });

  it('cuenta con qué se relaciona la pieza que se mira, sin lo que está en otras láminas', () => {
    expect(decir({ tipo: 'elegir', pieza: 'cliente' })).toBe('«Cliente» necesita a «Líder».');
    expect(decir({ tipo: 'senalar', pieza: 'a' })).toBe('«Réplica A» sostiene a «Líder».');
    expect(decir({ tipo: 'elegir', pieza: 'sola' })).toBe(
      '«Sola» no se relaciona con nada más en esta lámina.',
    );
  });

  it('al tocar una relación explica qué une a las dos piezas', () => {
    expect(decir({ tipo: 'elegir', pieza: 'lider' }, { tipo: 'tocar-relacion', relacion: 3 })).toBe(
      '«Cliente» necesita a «Líder». Le manda las escrituras.',
    );
  });
});

describe('lo que cae', () => {
  it('nada, si nadie lo necesitaba', () => {
    expect(decirConsecuencias(tras({ tipo: 'quitar', pieza: 'sola' }), indice)).toBe(
      'Sin «Sola» no cae nada más.',
    );
  });

  it('cada cosa con su motivo, y detrás de lo que se esté mirando', () => {
    expect(
      decir(
        { tipo: 'senalar', pieza: 'sola' },
        { tipo: 'quitar', pieza: 'a' },
        { tipo: 'quitar', pieza: 'b' },
      ),
    ).toBe(
      '«Sola» no se relaciona con nada más en esta lámina. Sin «Réplica A», «Réplica B» cae también: ' +
        '«Disco» (es parte de «Réplica A»); ' +
        '«Líder» (de su grupo «réplicas» quedan 1 de 3, y necesita 2); ' +
        '«Cliente» (necesita a «Líder»).',
    );
  });
});
