import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { alcanza, avanza, clasesDe, claseDe, thompson } from './automata.ts';
import type { Automata, Lista } from './automata.ts';
import { escribir, escribirExpresion, leerExpresion } from './expresion.ts';
import type { Expresion } from './expresion.ts';

const leida = (texto: string): Expresion => {
  const una = leerExpresion(texto);
  if ('error' in una) throw new Error(`${texto}: ${una.error}`);
  return una.expresion;
};
const ENTERO = '0|[1-9](_?[0-9])*';

/** Las listas por las que se pasa leyendo un texto, la primera incluida. */
const pasea = (automata: Automata, texto: string): readonly Lista[] =>
  Array.from(texto).reduce<readonly Lista[]>(
    (listas, letra) => [...listas, avanza(automata, listas.at(-1) ?? [], letra.codePointAt(0) ?? 0).lista],
    [alcanza(automata, [automata.principio])],
  );
const reconoce = (automata: Automata, texto: string): boolean =>
  pasea(automata, texto).at(-1)?.includes(automata.final) === true;

/** Expresiones con a, b y c, y las tres operaciones. */
const { expresion } = fc.letrec<{ expresion: string }>((tie) => ({
  expresion: fc.oneof(
    { maxDepth: 3, withCrossShrink: true },
    fc.constantFrom('a', 'b', 'c', '[ab]', '[a-c]', '()'),
    fc.tuple(tie('expresion'), tie('expresion')).map(([a, b]) => `${a}${b}`),
    fc.tuple(tie('expresion'), tie('expresion')).map(([a, b]) => `(${a}|${b})`),
    fc.tuple(tie('expresion'), fc.constantFrom('*', '+', '?')).map(([a, signo]) => `(${a})${signo}`),
  ),
}));
const texto = fc.string({ unit: fc.constantFrom('a', 'b', 'c'), maxLength: 8 });

describe('leer una expresión', () => {
  it.each(['', '*a', '(a', 'a)', '[a', '[]', '[^a]', '[z-a]', 'a|*', 'a\\'])(
    'de «%s» se dice qué le pasa',
    (mala) => {
      expect(leerExpresion(mala)).toHaveProperty('error');
    },
  );

  it.each([ENTERO, '(a|b)*abb', 'a+', '\\*a', '(ab)?c', '[+\\-]?[0-9]+', 'a(bc)', 'a|(b|c)', '()|a', '()?'])(
    '%s vuelve a salir igual al escribirla',
    (una) => {
      expect(escribirExpresion(leida(una))).toBe(una);
    },
  );

  it.each([
    ['|', '()?'],
    ['|a', '()|a'],
    ['a|', 'a?'],
    ['(a)', 'a'],
    ['1.5', '1\\.5'],
    ['a{2}', 'a\\{2\\}'],
  ])('%s se escribe %s', (una, otra) => {
    expect(escribirExpresion(leida(una))).toBe(otra);
  });

  test.prop([expresion])('escrita y vuelta a leer es la misma', (una) => {
    expect(leida(escribirExpresion(leida(una)))).toEqual(leida(una));
  });

  it('dice qué trozo de lo escrito es cada operación', () => {
    const entera = leida(ENTERO);
    const suyos = thompson(entera).trozos.map(({ expresion: una }) => {
      const { texto, trozo } = escribir(entera, una);
      return trozo === null ? null : texto.slice(...trozo);
    });
    expect(suyos).toEqual([
      '0',
      '[1-9]',
      '_',
      '?',
      '_?',
      '[0-9]',
      '_?[0-9]',
      '(_?[0-9])*',
      '[1-9](_?[0-9])*',
      ENTERO,
    ]);
  });
});

describe('el autómata', () => {
  it('leyendo `12_3` pasa por las listas que escribe el ejemplo del capítulo', () => {
    const { pasos } = z
      .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
      .parse(JSON.parse(readFileSync('ejemplos/gramaticas/de-l/resultados.json', 'utf8')));
    const salida = pasos.find(({ id }) => id === 'pasea-entero')?.salida ?? '';
    const suyas = salida
      .trimEnd()
      .split('\n')
      .slice(1)
      .map((renglon) => (/ {2,}((?:\d+ ?)+)$/u.exec(renglon)?.[1] ?? '').trim());
    expect(suyas).toHaveLength(5);
    expect(pasea(thompson(leida(ENTERO)), '12_3').map((lista) => lista.join(' '))).toEqual(suyas);
  });

  test.prop([expresion, texto])(
    'reconoce los mismos textos que las expresiones de JavaScript',
    (una, escrito) => {
      expect(reconoce(thompson(leida(una)), escrito)).toBe(new RegExp(`^(?:${una})$`, 'u').test(escrito));
    },
  );

  test.prop([expresion])(
    'cada operación pone dos estados y cuatro pasos como mucho, y juntar no pone ninguno',
    (una) => {
      const { estados, trozos, pasos, final } = thompson(leida(una));
      const conEstados = trozos.filter(({ expresion: { clase } }) => clase !== 'seguidas');
      expect(estados).toBe(2 * conEstados.length + 1);
      // Del final no sale nada, y de los demás, dos pasos libres o uno con letra.
      for (let estado = 0; estado < estados; estado += 1) {
        const salen = pasos.filter(({ de }) => de === estado);
        expect(salen.length).toBeLessThanOrEqual(salen.some(({ clase }) => clase === 'letra') ? 1 : 2);
        expect(salen.length === 0).toBe(estado === final);
      }
      // Los de dentro se acaban antes.
      trozos.forEach(({ dentro }, lugar) => {
        for (const otro of dentro) expect(otro).toBeLessThan(lugar);
      });
    },
  );

  test.prop([expresion, texto])(
    'los pasos que se dan salen de la lista y llevan a la siguiente',
    (una, escrito) => {
      const automata = thompson(leida(una));
      const lista = pasea(automata, escrito).at(-1) ?? [];
      for (const { rango } of clasesDe(automata)) {
        const { dados, llegan, lista: otra } = avanza(automata, lista, rango[0]);
        const suyos = dados.flatMap((lugar) => automata.pasos[lugar] ?? []);
        expect(suyos.every(({ clase, de }) => clase === 'letra' && lista.includes(de))).toBe(true);
        expect(suyos.map(({ a }) => a).sort((a, b) => a - b)).toEqual(llegan);
        expect(llegan.every((estado) => otra.includes(estado))).toBe(true);
      }
    },
  );

  it('parte el alfabeto por donde lo parte la expresión', () => {
    const clases = clasesDe(thompson(leida(ENTERO)));
    expect(clases.map(({ escrita }) => escrita)).toEqual(['0', '1-9', '_']);
    expect(['0', '7', '_', 'x'].map((letra) => claseDe(clases, letra))).toEqual([0, 1, 2, -1]);
  });

  test.prop([expresion, texto])('dos letras de la misma clase llevan a la misma lista', (una, escrito) => {
    const automata = thompson(leida(una));
    const clases = clasesDe(automata);
    const lista = pasea(automata, escrito).at(-1) ?? [];
    for (const {
      rango: [desde, hasta],
    } of clases)
      expect(avanza(automata, lista, desde).lista).toEqual(avanza(automata, lista, hasta).lista);
  });
});
