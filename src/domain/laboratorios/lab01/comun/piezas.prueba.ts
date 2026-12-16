import { describe, expect, it } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { piezasCambiadas } from './piezas.ts';

interface EstadoMinimo {
  readonly a: number;
  readonly b: number;
  readonly conHijo: boolean;
}

const raices = (): readonly IdPieza[] => ['caja-a', 'caja-b'];

function examinar(estado: EstadoMinimo, id: IdPieza): PiezaViva | null {
  if (id === 'caja-a') {
    return {
      id,
      padre: null,
      nombre: 'Caja A',
      valor: String(estado.a),
      explicacion: 'Primera caja.',
      partes: estado.conHijo ? ['caja-a/hijo'] : [],
      relaciones: [],
    };
  }
  if (id === 'caja-a/hijo' && estado.conHijo) {
    return {
      id,
      padre: 'caja-a',
      nombre: 'Hijo',
      valor: String(estado.a),
      explicacion: 'Parte de A.',
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'caja-b') {
    return {
      id,
      padre: null,
      nombre: 'Caja B',
      valor: String(estado.b),
      explicacion: 'Segunda caja.',
      partes: [],
      relaciones: [],
    };
  }
  return null;
}

describe('piezasCambiadas', () => {
  it('devuelve vacío cuando nada visible cambia', () => {
    const estado: EstadoMinimo = { a: 1, b: 2, conHijo: false };
    expect(piezasCambiadas(estado, { ...estado }, raices, examinar)).toEqual([]);
  });

  it('señala solo las piezas cuyo valor o estructura cambia, incluyendo apariciones y desapariciones', () => {
    const antes: EstadoMinimo = { a: 1, b: 2, conHijo: false };
    const despues: EstadoMinimo = { a: 3, b: 2, conHijo: true };
    expect(piezasCambiadas(antes, despues, raices, examinar)).toEqual(['caja-a', 'caja-a/hijo']);
    expect(piezasCambiadas(despues, antes, raices, examinar)).toEqual(['caja-a', 'caja-a/hijo']);
  });
});
