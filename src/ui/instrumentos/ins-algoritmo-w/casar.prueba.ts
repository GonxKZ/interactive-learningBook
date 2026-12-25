import { describe, expect, it } from 'vitest';
import { leer } from '#dominio/instrumentos/ins-algoritmo-w/programa.ts';
import { recorrer } from '#dominio/instrumentos/ins-algoritmo-w/traza.ts';
import { casar } from './casar.ts';

const igualdadesDe = (programa: string) => {
  const lectura = leer(programa);
  if (!lectura.bien) throw new Error(lectura.motivo);
  return recorrer(lectura.arbol, true).at(-1)?.igualdades ?? [];
};
/** «t2:t3 -> t4*» es una pareja que resuelve algo, y con «!» la que choca. */
const COMO = { resuelve: '*', choca: '!', igual: '=', 'sin-mirar': '?' } as const;
const casadas = (programa: string): readonly string[] =>
  igualdadesDe(programa).map(({ uno, otro }) =>
    casar(uno, otro)
      .map((trozo) => (typeof trozo === 'string' ? trozo : `[${trozo.uno}:${trozo.otro}${COMO[trozo.como]}]`))
      .join(''),
  );

describe('dos tipos, uno encima del otro', () => {
  it('una letra casa con lo que haya debajo, entero', () => {
    expect(casadas('fn f => fn g => fn x => f (g x)')).toEqual(['[t2:t3 -> t4*]', '[t1:t4 -> t5*]']);
  });

  it('dos funciones se abren en lo que entra y lo que sale', () => {
    expect(casadas('let id = fn x => x in (id 1, id true)')).toEqual([
      '[t2:int*] -> [t2:t3*]',
      '[t4:bool*] -> [t4:t5*]',
    ]);
  });

  it('donde chocan se para, y lo que queda no se mira', () => {
    expect(casadas('(fn id => (id 1, id true)) (fn x => x)')).toEqual([
      '[t1:int -> t2*]',
      '[int:bool!] -> [t2:t3?]',
    ]);
  });

  it('se abre también lo de dentro, con sus paréntesis', () => {
    const caja = casadas('let r = ref (fn x => x) in (r := (fn n => n + 1), (!r) true)');
    expect(caja[0]).toBe('[t1:t2 -> t2*] -> [t1 ref:t3*]');
    expect(caja[1]).toBe('[t4:t2 -> t2*] ref -> [t4 -> t4:t5*]');
    expect(caja[4]).toBe('([t2:int*] -> [t2:int=]) -> [t2 -> t2:t9*]');
    expect(caja[5]).toBe('[t10:int -> int*] ref -> [t10:t11*]');
  });

  it('una letra que se contiene a sí misma choca', () => {
    expect(casadas('fn x => x x')).toEqual(['[t1:t1 -> t2!]']);
  });
});
