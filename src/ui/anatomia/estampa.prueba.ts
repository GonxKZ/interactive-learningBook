import { describe, expect, it } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { crearMarcador } from './estampa.ts';

const base = { categoria: 'ilustracion', queEs: 'q', porQue: 'p', padre: null } as const;
const lamina: Lamina = {
  id: 'lam-prueba',
  titulo: 't',
  pregunta: 'p',
  omite: ['o'],
  fuentes: [{ recurso: 'r', lugar: 'l' }],
  piezas: [
    { ...base, id: 'l1d', nombre: 'L1' },
    { ...base, id: 'l2', nombre: 'L2' },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'l2', hacia: 'l1d', explicacion: 'e' },
    { tipo: 'copia', desde: 'l1d', hacia: 'l2', explicacion: 'e' },
    { tipo: 'invalida', desde: 'l2', hacia: 'l1d', explicacion: 'e' },
  ],
  recorridos: [],
};

describe('marcar lo que se dibuja', () => {
  const { pieza, relacion } = crearMarcador(lamina);

  it('una pieza lleva su identificador', () => {
    expect(pieza('l1d')).toEqual({ 'data-pieza': 'l1d' });
  });

  it('una relación lleva su número, sus extremos y su verbo', () => {
    expect(relacion('l1d', 'l2')).toEqual({
      'data-relacion': '1',
      'data-desde': 'l1d',
      'data-hacia': 'l2',
      'data-tipo': 'copia',
    });
    expect(relacion('l2', 'l1d', 'invalida')).toMatchObject({ 'data-relacion': '2' });
  });

  it('lo que la lámina no tiene no se puede marcar', () => {
    expect(() => pieza('l3')).toThrow('marca la pieza «l3», que no existe');
    expect(() => relacion('l1d', 'l3')).toThrow('de «l1d» a «l3» que no existe');
    expect(() => relacion('l1d', 'l2', 'alimenta')).toThrow('que no existe');
  });

  it('si hay varias entre las mismas dos piezas, hay que decir cuál', () => {
    expect(() => relacion('l2', 'l1d')).toThrow('di el verbo');
  });
});
