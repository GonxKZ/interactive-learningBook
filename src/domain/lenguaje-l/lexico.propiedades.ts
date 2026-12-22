import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { fraseDe } from './_pruebas/frases.ts';
import { avanzar, partirEnFichas } from './lexico.ts';
import { PRINCIPIO, trozoDe } from './posicion.ts';

/** Texto con muchos trozos de L y muchos que no lo son. */
const casiL = fc
  .array(
    fc.oneof(
      fc.constantFrom(
        'si',
        'sino',
        'y',
        '_',
        '1',
        '0',
        '.',
        '..',
        '"',
        '\\',
        '\\u{41}',
        '#',
        '//',
        '/*',
        '*/',
      ),
      fc.constantFrom(
        '\n',
        '\r\n',
        '\r',
        '\t',
        ' ',
        '\u00A0',
        '−',
        '“',
        '”',
        '&&',
        '!',
        '[',
        "'",
        'e+',
        '\uFEFF',
        '\u200B',
        'а',
        '；',
        ']',
        '🚀',
        'n\u0303',
      ),
      fc.string({ unit: 'grapheme', maxLength: 5 }),
    ),
    { maxLength: 40 },
  )
  .map((trozos) => trozos.join(''));

describe('partir en fichas cualquier texto', () => {
  test.prop([casiL], { numRuns: casos(500) })(
    'cubre el texto en orden, sin pisarse y sin perder el sitio',
    (fuente) => {
      const { texto, fichas, errores } = partirEnFichas(fuente);
      let anterior = PRINCIPIO;
      for (const { tramo } of fichas) {
        expect(tramo.inicio.indice).toBeGreaterThanOrEqual(anterior.indice);
        // La posición guardada es la que sale de contar otra vez desde el principio.
        expect(tramo.inicio).toEqual(avanzar(PRINCIPIO, texto.slice(0, tramo.inicio.indice)));
        expect(tramo.fin).toEqual(avanzar(tramo.inicio, trozoDe(texto, tramo)));
        anterior = tramo.fin;
      }
      expect(fichas.at(-1)?.clase).toBe('fin');
      expect(fichas.filter(({ clase }) => clase === 'fin')).toHaveLength(1);
      expect(fichas.at(-1)?.tramo.fin.indice).toBe(texto.length);
      for (const { tramo } of errores) expect(trozoDe(texto, tramo)).not.toBe('');
    },
  );

  test.prop([casiL], { numRuns: casos(300) })(
    'lo que queda entre las fichas son espacios, comentarios o algo señalado como error',
    (fuente) => {
      const { texto, fichas, errores } = partirEnFichas(fuente);
      const senalado = (indice: number): boolean =>
        errores.some(({ tramo }) => tramo.inicio.indice <= indice && indice < tramo.fin.indice);
      let desde = 0;
      for (const { tramo } of fichas) {
        const hueco = texto
          .slice(desde, tramo.inicio.indice)
          .replace(/^\uFEFF/u, () => (desde === 0 ? ' ' : '\uFEFF'))
          .replace(/#[^\n\r]*/gu, (nota) => ' '.repeat(nota.length));
        for (const [lugar, letra] of hueco.split('').entries()) {
          expect(/[ \t\n\r]/u.test(letra) || senalado(desde + lugar)).toBe(true);
        }
        desde = tramo.fin.indice;
      }
    },
  );

  test.prop([fraseDe('programa')], { numRuns: casos(200) })(
    'da las mismas fichas si se escriben separadas por espacios, saltos o comentarios',
    (lexemas) => {
      const leidas = (separacion: string): readonly string[] =>
        partirEnFichas(lexemas.join(separacion)).fichas.map(({ clase, lexema }) => `${clase} ${lexema}`);
      const conEspacios = leidas(' ');
      expect(conEspacios.slice(0, -1).map((ficha) => ficha.split(' ').slice(1).join(' '))).toEqual(lexemas);
      expect(leidas('\n')).toEqual(conEspacios);
      expect(leidas(' # sino "\r\n')).toEqual(conEspacios);
    },
  );
});
