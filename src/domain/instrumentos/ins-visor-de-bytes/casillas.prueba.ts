import { describe, expect, it } from 'vitest';
import type { Casilla } from './casillas.ts';
import { casillas } from './casillas.ts';
import type { EstadoDelVisor } from './estado.ts';
import { motor } from './motor.ts';
import { codificar } from './texto.ts';

const con = (cambios: Partial<EstadoDelVisor>): EstadoDelVisor => ({
  ...motor.iniciar({ bytes: codificar('hola'), cursor: 0, orden: 'little', como: 'latin-1', guion: [] }),
  ...cambios,
});
const tira = (...bytes: readonly number[]): readonly number[] =>
  Array.from({ length: 16 }, (_, lugar) => bytes[lugar] ?? 0);

/** Cada casilla en una línea: `[h]` empieza y acaba en ella, `[é` sigue en la de al lado. */
const enBreve = ({ dice, clase, empieza, acaba }: Casilla): string => {
  if (clase === null) return '';
  if (clase === 'fin' || clase === 'error') return clase;
  return `${empieza ? '[' : ''}${dice}${acaba ? ']' : ''}`;
};
const dicho = (cambios: Partial<EstadoDelVisor>): readonly string[] => {
  const todas = casillas(con(cambios)).map(enBreve);
  expect(todas).toHaveLength(16);
  return todas.slice(0, todas.findLastIndex((una) => una !== '') + 1);
};

describe('lo que dice cada byte en la lectura que está puesta', () => {
  it('en Latin-1, una letra cada uno, y el primer cero acaba el texto', () => {
    expect(dicho({})).toEqual(['[h]', '[o]', '[l]', '[a]', 'fin']);
  });

  it('en UTF-8, una letra puede ocupar varios', () => {
    const bytes = tira(...codificar('café'));
    expect(dicho({ bytes, como: 'utf-8' })).toEqual(['[c]', '[a]', '[f]', '[é', ']', 'fin']);
    expect(dicho({ bytes })).toEqual(['[c]', '[a]', '[f]', '[Ã]', '[©]', 'fin']);
    expect(casillas(con({ bytes, como: 'utf-8' }))[3]).toMatchObject({ cuantos: 2 });
  });

  it('lo que no se ve se escribe de otra manera', () => {
    expect(dicho({ bytes: tira(0x83, 0x20) })).toEqual(['[‹83›]', '[␣]', 'fin']);
    expect(dicho({ bytes: tira(...codificar('e\u0301')), como: 'utf-8' })).toEqual([
      '[e]',
      '[◌\u0301',
      ']',
      'fin',
    ]);
  });

  it('donde el UTF-8 se para, lo dice, y desde ahí no se lee nada', () => {
    expect(dicho({ bytes: tira(0x63, 0x61, 0x66, 0xe9, 0x21), como: 'utf-8' })).toEqual([
      '[c]',
      '[a]',
      '[f]',
      'error',
    ]);
  });

  it('un texto que llena la tira no tiene fin', () => {
    expect(dicho({ bytes: Array.from({ length: 16 }, () => 0x61) })).toEqual(
      Array.from({ length: 16 }, () => '[a]'),
    );
  });

  it('en un entero, por cuánto se multiplica', () => {
    expect(dicho({ como: 'u32' })).toEqual(['[1', '256', '256²', '256³]']);
    expect(dicho({ como: 'u32', orden: 'big' })).toEqual(['[256³', '256²', '256', '1]']);
    expect(dicho({ como: 'u8' })).toEqual(['[1]']);
  });

  it('en un número con decimales no hay nada que decir de cada uno', () => {
    expect(dicho({ como: 'f32' })).toEqual(['[', '', '', ']']);
    expect(
      casillas(con({ como: 'f32' }))
        .slice(0, 5)
        .map(({ clase }) => clase),
    ).toEqual(['decimal', 'decimal', 'decimal', 'decimal', null]);
  });

  it('se cuenta desde el cursor, y si no cabe no usa ninguno', () => {
    expect(dicho({ cursor: 2 })).toEqual(['', '', '[l]', '[a]', 'fin']);
    expect(dicho({ cursor: 1, como: 'u16' })).toEqual(['', '[1', '256]']);
    expect(dicho({ cursor: 14, como: 'u32' })).toEqual([]);
    expect(dicho({ cursor: 9 })).toEqual(['', '', '', '', '', '', '', '', '', 'fin']);
  });
});
