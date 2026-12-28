import { describe, expect, it } from 'vitest';
import { guardar, loQuePone } from './escrito.ts';
import type { EstadoDelVisor } from './estado.ts';
import { motor } from './motor.ts';
import { codificar } from './texto.ts';

const con = (cambios: Partial<EstadoDelVisor>): EstadoDelVisor => ({
  ...motor.iniciar({ bytes: codificar('hola'), cursor: 0, orden: 'little', como: 'latin-1', guion: [] }),
  ...cambios,
});

describe('lo que escribe el lector', () => {
  it('con una lectura de texto, es un texto', () => {
    expect(guardar('80', 'latin-1')).toEqual({ tipo: 'escribir-texto', texto: '80' });
    expect(guardar('', 'utf-8')).toEqual({ tipo: 'escribir-texto', texto: '' });
  });

  it('con una de enteros, un entero, con todas sus cifras', () => {
    expect(guardar('80', 'u32')).toEqual({ tipo: 'escribir-numero', como: 'u32', numero: 80n });
    expect(guardar(' 1\u202F634\u202F496 360 ', 'u32')).toMatchObject({ numero: 1_634_496_360n });
    expect(guardar('−5', 'u8')).toMatchObject({ numero: -5n });
    expect(guardar('18446744073709551615', 'u64')).toMatchObject({ numero: 18_446_744_073_709_551_615n });
  });

  it('con una de decimales, con coma, con punto o con potencia de diez', () => {
    const numero = (texto: string) => {
      const accion = guardar(texto, 'f64');
      return accion?.tipo === 'escribir-numero' ? accion.numero : null;
    };
    expect(numero('97,52')).toBe(97.52);
    expect(numero('97.52')).toBe(97.52);
    expect(numero('2,725912 · 10²⁰')).toBe(2.725912e20);
    expect(numero('8 · 10⁻³¹⁵')).toBe(8e-315);
    expect(numero('-1e3')).toBe(-1000);
    expect(numero('−0')).toBe(-0);
  });

  it('lo que no es un número no se guarda', () => {
    for (const texto of ['', ' ', 'hola', '1,5,2', '12 monos', '0x50', 'infinito']) {
      expect(guardar(texto, 'f64'), texto).toBeNull();
      expect(guardar(texto, 'u32'), texto).toBeNull();
    }
  });

  it('un número con decimales llega al motor, que es quien dice que no cabe', () => {
    const accion = guardar('1,5', 'u32');
    expect(accion).toEqual({ tipo: 'escribir-numero', como: 'u32', numero: 1.5 });
  });
});

describe('lo que pone antes de escribir', () => {
  it('es lo que se lee, dicho como se escribiría', () => {
    expect(loQuePone(con({}))).toBe('hola');
    expect(loQuePone(con({ como: 'u32' }))).toBe('1\u202F634\u202F496\u202F360');
    expect(loQuePone(con({ como: 'f32' }))).toBe('2,725912 · 10²⁰');
  });

  it('un texto siempre se escribe en UTF-8, así que sale leído en UTF-8', () => {
    const bytes = con({}).bytes.map((_, lugar) => codificar('café')[lugar] ?? 0);
    expect(loQuePone(con({ bytes, como: 'latin-1' }))).toBe('café');
  });

  it('si no hay número que escribir, nada', () => {
    expect(loQuePone(con({ como: 'u64', cursor: 12 }))).toBe('');
    const infinito = [0, 0, 0x80, 0x7f];
    const bytes = con({}).bytes.map((_, lugar) => infinito[lugar] ?? 0);
    expect(loQuePone(con({ bytes, como: 'f32' }))).toBe('');
  });
});
