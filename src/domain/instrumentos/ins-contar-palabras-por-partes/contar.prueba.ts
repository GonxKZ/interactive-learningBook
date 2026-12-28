/** Las tres maneras tienen que contar lo mismo, y lo mismo que se cuenta sin mirar letra a letra. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { dentro, letrasDelTexto, lleva, MANERAS, miradasDe, PARTES, suma, vistasPor } from './contar.ts';

const unTexto = fc.string({ unit: fc.constantFrom('a', 'b', ' ', '\n', '\t'), maxLength: 14 });

describe('cada cuenta', () => {
  test.prop([unTexto])('da lo mismo que contar el texto entero de otra manera', (texto) => {
    const letras = letrasDelTexto(texto);
    const todas = PARTES.map((parte) => lleva(parte, letras, letras.length));
    expect(todas).toEqual([texto.length, texto.split('\n').length - 1, texto.match(/[ab]+/gu)?.length ?? 0]);
  });

  it('dos espacios seguidos no son otra palabra, y el texto puede empezar por uno', () => {
    expect(lleva('palabras', letrasDelTexto('a  b'), 4)).toBe(2);
    expect(lleva('palabras', letrasDelTexto('  a'), 3)).toBe(1);
  });

  test.prop([unTexto])('la de las palabras suma justo al pasar de fuera a dentro', (texto) => {
    const letras = letrasDelTexto(texto);
    letras.forEach((_, sitio) => {
      expect(suma('palabras', letras, sitio) === 1).toBe(dentro(letras, sitio) && !dentro(letras, sitio - 1));
    });
  });
});

describe('el orden en que se miran', () => {
  it('con tres vueltas se llena por filas, y si no, por columnas', () => {
    expect(miradasDe('tres-vueltas', 2)).toEqual([
      { sitio: 0, partes: ['letras'] },
      { sitio: 1, partes: ['letras'] },
      { sitio: 0, partes: ['lineas'] },
      { sitio: 1, partes: ['lineas'] },
      { sitio: 0, partes: ['palabras'] },
      { sitio: 1, partes: ['palabras'] },
    ]);
    expect(miradasDe('de-una-vez', 2)).toEqual([
      { sitio: 0, partes: PARTES },
      { sitio: 1, partes: PARTES },
    ]);
  });

  it.each(MANERAS)('%s: lo que ha visto cada cuenta son las miradas en las que estaba', (manera) => {
    const cuantas = 5;
    const todas = miradasDe(manera, cuantas);
    for (let dadas = 0; dadas <= todas.length; dadas += 1)
      for (const parte of PARTES)
        expect(vistasPor(parte, manera, cuantas, dadas)).toBe(
          todas.slice(0, dadas).filter(({ partes }) => partes.includes(parte)).length,
        );
  });
});
