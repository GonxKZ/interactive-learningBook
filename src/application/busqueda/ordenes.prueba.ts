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

  it('cada una dice en qué cajón busca y no lleva nada al lado', () => {
    expect(ordenesDeCajones().map(({ id, titulo, detalle }) => [id, titulo, detalle])).toEqual([
      ['solo-terminos', 'Buscar solo en los términos', ''],
      ['solo-capitulos', 'Buscar solo en los capítulos', ''],
      ['solo-laminas', 'Buscar solo en las láminas', ''],
      ['solo-laboratorios', 'Buscar solo en los laboratorios', ''],
      ['solo-formulas', 'Buscar solo en las fórmulas', ''],
      ['solo-secuencias', 'Buscar solo en el paso a paso', ''],
      ['solo-rayosx', 'Buscar solo en los rayos X', ''],
      ['solo-mitos', 'Buscar solo en los mitos', ''],
      ['solo-historia', 'Buscar solo en la historia', ''],
      ['solo-biblioteca', 'Buscar solo en la biblioteca', ''],
    ]);
  });

  // Quien busca no tiene por qué saber cómo se llama aquí cada cosa.
  it.each([
    ['glosario', ['terminos']],
    ['palabras', ['terminos']],
    ['apartados', ['capitulos']],
    ['libro', ['capitulos', 'biblioteca']],
    ['dibujos', ['laminas']],
    ['despieces', ['laminas']],
    ['instrumentos', ['laboratorios']],
    ['escenas', ['laboratorios']],
    ['simuladores', ['laboratorios']],
    ['ecuaciones', ['formulas']],
    ['secuencias', ['secuencias']],
    ['protocolos', ['secuencias']],
    ['ensamblador', ['rayosx']],
    ['errores', ['mitos']],
    ['creencias', ['mitos']],
    ['hitos', ['historia']],
    ['temas', ['historia']],
    ['rutas', ['historia']],
    ['obras', ['biblioteca']],
    ['libros', ['biblioteca']],
    ['artículos', ['biblioteca']],
    ['autores', ['biblioteca']],
  ])('«%s» también lleva a su cajón', (palabra, cajones) => {
    expect(buscarOrdenes(palabra, ordenesDeCajones()).map(({ cajon }) => cajon)).toEqual(cajones);
  });
});
