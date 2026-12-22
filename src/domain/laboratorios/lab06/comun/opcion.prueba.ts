import { describe, expect, it } from 'vitest';
import { disponerValor, escribirTipo } from './opcion.ts';
import type { TipoDeValor } from './opcion.ts';

const opcion = (dentro: TipoDeValor): TipoDeValor => ({ opcion: dentro });
const bytes = (tipo: TipoDeValor): number => disponerValor(tipo).tamano;
const ninguno = (tipo: TipoDeValor) => disponerValor(tipo).ninguno;

describe('un `Option` de Rust', () => {
  it('no ocupa nada de más si el tipo tiene algún valor que no usa', () => {
    expect([bytes('&u8'), bytes(opcion('&u8'))]).toEqual([8, 8]);
    expect([bytes('NonZeroU32'), bytes(opcion('NonZeroU32'))]).toEqual([4, 4]);
    expect([bytes('bool'), bytes(opcion('bool'))]).toEqual([1, 1]);
    expect([bytes('char'), bytes(opcion('char'))]).toEqual([4, 4]);
  });

  it('necesita sitio para la marca si el tipo usa todos sus valores', () => {
    expect([bytes('u64'), bytes(opcion('u64'))]).toEqual([8, 16]);
    expect([bytes('u32'), bytes(opcion('u32'))]).toEqual([4, 8]);
    expect([bytes('u8'), bytes(opcion('u8'))]).toEqual([1, 2]);
    expect([bytes('f64'), bytes(opcion('f64'))]).toEqual([8, 16]);
  });

  it('escribe la ausencia con un valor que el tipo no usa', () => {
    expect(ninguno(opcion('&u8'))).toEqual({ octetos: 8, valor: 0n });
    expect(ninguno(opcion('NonZeroU32'))).toEqual({ octetos: 4, valor: 0n });
    expect(ninguno(opcion('bool'))).toEqual({ octetos: 1, valor: 2n });
    expect(ninguno(opcion('char'))).toEqual({ octetos: 4, valor: 0xffff_ffffn });
    expect(ninguno(opcion('u32'))).toEqual({ octetos: 4, valor: 0n });
    expect(ninguno('u32')).toBeNull();
  });

  it('dice dónde queda el dato cuando hay marca', () => {
    expect(disponerValor(opcion('u64'))).toMatchObject({ dato: 8, alineacion: 8 });
    expect(disponerValor(opcion('&u8'))).toMatchObject({ dato: 0 });
  });

  it('uno dentro de otro aprovecha los valores que le sobran a la marca', () => {
    expect(bytes(opcion(opcion('bool')))).toBe(1);
    expect(ninguno(opcion(opcion('bool')))).toMatchObject({ valor: 0xffn });
    expect(ninguno(opcion(opcion(opcion('bool'))))).toMatchObject({ valor: 0xfen });
    expect(bytes(opcion(opcion('u32')))).toBe(8);
    expect(ninguno(opcion(opcion('u32')))).toMatchObject({ valor: 2n });
    // Un puntero solo tiene libre el cero: el segundo `Option` ya necesita su marca.
    expect(bytes(opcion(opcion('&u8')))).toBe(16);
  });

  it('se escribe con su nombre de Rust', () => {
    expect(escribirTipo('&u8')).toBe('&u8');
    expect(escribirTipo(opcion(opcion('u32')))).toBe('Option<Option<u32>>');
  });
});
