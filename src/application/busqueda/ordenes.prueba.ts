import { describe, expect, it } from 'vitest';
import { buscarOrdenes, ordenesDeCajones, soloOrdenes } from './ordenes.ts';
import type { Orden } from './ordenes.ts';

const TEMA: Orden = {
  id: 'tema',
  titulo: 'Cambiar entre el tema claro y el oscuro',
  detalle: '',
  tecla: 't',
  otras: ['noche', 'modo'],
};
const SIGUIENTE: Orden = {
  id: 'siguiente',
  titulo: 'Ir al capítulo siguiente',
  detalle: '2·9 La TLB',
  tecla: null,
  otras: [],
};
const ORDENES = [TEMA, SIGUIENTE];
const ids = (texto: string): readonly string[] => buscarOrdenes(texto, ORDENES).map(({ id }) => id);

describe('encontrar una orden', () => {
  it('por el principio de sus palabras, en cualquier orden, sin tildes ni mayúsculas', () => {
    expect(ids('tema')).toEqual(['tema']);
    expect(ids('OSCURO')).toEqual(['tema']);
    expect(ids('siguiente capi')).toEqual(['siguiente']);
  });

  it('también por otras palabras que no se ven y por su detalle', () => {
    expect(ids('noche')).toEqual(['tema']);
    expect(ids('tlb')).toEqual(['siguiente']);
  });

  it('todas las palabras tienen que estar', () => {
    expect(ids('tema siguiente')).toEqual([]);
    expect(ids('ema')).toEqual([]);
  });

  it('las palabras pequeñas no estorban, pero solas no encuentran nada', () => {
    expect(ids('ir a la siguiente')).toEqual(['siguiente']);
    expect(ids('el')).toEqual([]);
  });

  it('con una letra o sin ninguna no sale nada', () => {
    expect(ids('t')).toEqual([]);
    expect(ids('')).toEqual([]);
    expect(ids('te')).toEqual(['tema']);
  });
});

describe('con «>» delante', () => {
  it('solo se buscan órdenes', () => {
    expect(soloOrdenes('>tema')).toBe(true);
    expect(soloOrdenes('  > tema')).toBe(true);
    expect(soloOrdenes('a > b')).toBe(false);
  });

  it('salen todas hasta que se escribe algo, aunque sea una letra', () => {
    expect(ids('>')).toEqual(['tema', 'siguiente']);
    expect(ids('> s')).toEqual(['siguiente']);
  });
});

describe('buscar solo en un cajón', () => {
  it('hay una orden para cada uno', () => {
    const ordenes = ordenesDeCajones();
    expect(ordenes).toHaveLength(10);
    expect(buscarOrdenes('láminas', ordenes).map(({ titulo }) => titulo)).toEqual([
      'Buscar solo en las láminas',
    ]);
    expect(buscarOrdenes('piezas', ordenes).map(({ cajon }) => cajon)).toEqual(['laminas']);
    expect(buscarOrdenes('mitos', ordenes).map(({ titulo }) => titulo)).toEqual(['Buscar solo en los mitos']);
  });
});
