import { describe, expect, it } from 'vitest';
import type { Anatomia } from '../anatomia/anatomia.ts';
import { relatoDe } from './relato.ts';

const comun = { categoria: 'implementacion', porQue: 'Porque sí.' } as const;
const anatomia: Anatomia = {
  piezas: [
    {
      ...comun,
      id: 'celda',
      padre: null,
      nombre: 'Celda',
      queEs: 'Un bit.',
      sinElla: 'No hay bit.',
      detalle: ['Se vacía.'],
    },
    {
      ...comun,
      id: 'transistor',
      padre: 'celda',
      nombre: 'Transistor',
      queEs: 'Un interruptor.',
      sinElla: 'No se elige.',
    },
    { ...comun, id: 'cable', padre: null, nombre: 'Cable', queEs: 'Un cable.', sinElla: 'No sale.' },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'celda',
      hacia: 'transistor',
      explicacion: 'Sin él no se habla con una sola.',
    },
    { tipo: 'controla', desde: 'cable', hacia: 'transistor', explicacion: 'Lo abre.' },
  ],
  recorridos: [
    {
      id: 'bajar',
      titulo: 'Bajar',
      pasos: [
        { pieza: 'celda', texto: 'La celda.' },
        { pieza: 'transistor', texto: 'El transistor.' },
      ],
    },
    {
      id: 'leer',
      titulo: 'Leer',
      pasos: [
        { pieza: 'cable', texto: 'Sube.' },
        { pieza: 'transistor', texto: 'Conduce.' },
      ],
    },
  ],
};

describe('relatoDe', () => {
  it('cuenta los vínculos por los dos lados, con el verbo que toca', () => {
    expect(relatoDe(anatomia, 'transistor', []).uniones).toEqual([
      {
        verbo: 'sostiene a',
        pieza: 'celda',
        nombre: 'Celda',
        explicacion: 'Sin él no se habla con una sola.',
        enOtraLamina: false,
      },
      { verbo: 'obedece a', pieza: 'cable', nombre: 'Cable', explicacion: 'Lo abre.', enOtraLamina: false },
    ]);
  });

  it('dice qué deja de funcionar sin ella, en cadena', () => {
    expect(relatoDe(anatomia, 'transistor', []).caen).toEqual(['Celda']);
    expect(relatoDe(anatomia, 'cable', []).caen).toEqual([]);
  });

  it('sus casos son los recorridos en los que interviene, salvo los que ya se cuentan de otra manera', () => {
    expect(relatoDe(anatomia, 'transistor', ['bajar']).casos).toEqual([
      { titulo: 'Leer', textos: ['Conduce.'] },
    ]);
  });

  it('no deja pasar una pieza que la lámina no explica', () => {
    expect(() => relatoDe(anatomia, 'nada', [])).toThrow('nada');
  });
});
