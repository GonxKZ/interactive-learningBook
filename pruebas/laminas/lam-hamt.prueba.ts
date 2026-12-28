/** El árbol de la lámina, contra lo que imprime `trie.py`, y lo que se enciende al buscar en él. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-hamt/lamina.ts';
import { estadoDelPaso, montaje, RAIZ, ramaDe, REPOSO, unosDe } from '#contenido/laminas/lam-hamt/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-hamt/montaje.ts';

const salida = readFileSync('ejemplos/inmutabilidad/trie/resultados.json', 'utf8').replaceAll('\\n', '\n');
/** Lo que sale en cada renglón «silla    10 21  4»: la palabra y sus tres primeros grupos de cinco bits. */
const GRUPOS = [...salida.matchAll(/(\p{L}+) +(\d+) +(\d+) +(\d+)$/gmu)].map(
  ([, palabra = '', ...suyos]) => ({
    palabra,
    suyos: suyos.map(Number),
  }),
);

const BUSCAR = 'buscar-silla';
const solidosDe = (estado: Estado) => montaje(estado).solidos;
const textoDe = (id: string, estado: Estado = REPOSO): string | undefined =>
  solidosDe(estado).find((solido) => solido.id === id)?.impresos?.[0]?.texto;
const encendidos = (paso: number): readonly string[] =>
  solidosDe(estadoDelPaso(BUSCAR, paso - 1)).flatMap(({ id, luz = 0 }) => (luz > 0.6 ? [id] : []));
const queEs = (cual: string): string => lamina.piezas.find(({ id }) => id === cual)?.queEs ?? '';

describe('el árbol', () => {
  it('manda cada palabra por las ramas que imprime el programa', () => {
    expect(GRUPOS.map(({ palabra }) => palabra)).toEqual(['cama', 'mesa', 'silla', 'lámpara']);
    for (const { palabra, suyos } of GRUPOS)
      expect([0, 1, 2].map((nivel) => ramaDe(palabra, nivel))).toEqual(suyos);
  });

  it('tiene el mismo mapa en la raíz, y un hueco por cada uno', () => {
    const [, mapa, huecos] = /mapa de la raíz: ([01]{32}), con (\d+) huecos/u.exec(salida) ?? [];
    expect(RAIZ.mapa.toString(2).padStart(32, '0')).toBe(mapa);
    expect(RAIZ.huecos).toHaveLength(Number(huecos));
  });

  it('junta en el hueco de «mesa» la palabra que se ha añadido, y las separa un nivel más abajo', () => {
    expect(ramaDe('taza')).toBe(ramaDe('mesa'));
    expect(ramaDe('taza', 1)).not.toBe(ramaDe('mesa', 1));
    const hijo = RAIZ.huecos[unosDe(RAIZ.mapa).indexOf(ramaDe('mesa'))];
    expect(hijo).toMatchObject({ huecos: [{ clave: 'taza' }, { clave: 'mesa' }] });
  });
});

describe('en el papel', () => {
  it('los quince bits que se leen son los de abajo del hash de «silla»', () => {
    const bits = Array.from({ length: 15 }, (_, i) => textoDe(`hash/${String(14 - i)}`)).join('');
    const grupos = bits.match(/.{5}/gu)?.map((grupo) => parseInt(grupo, 2));
    expect(grupos).toEqual([2, 1, 0].map((nivel) => ramaDe('silla', nivel)));
    expect([2, 1, 0].map((nivel) => textoDe(`grupo/${String(nivel)}`))).toEqual(grupos?.map(String));
  });

  it('el mapa levanta un bit por cada rama que existe, con su número encima', () => {
    const altos = solidosDe(REPOSO).flatMap((solido) => {
      const bit = /^mapa\/(\d+)$/u.exec(solido.id)?.[1];
      return bit !== undefined && solido.forma === 'caja' ? [{ bit: Number(bit), alto: solido.mide[1] }] : [];
    });
    expect(altos).toHaveLength(32);
    const bajo = Math.min(...altos.map(({ alto }) => alto));
    const levantados = altos.filter(({ alto }) => alto > bajo).map(({ bit }) => bit);
    expect(levantados.toSorted((uno, otro) => uno - otro)).toEqual(unosDe(RAIZ.mapa));
    expect(levantados.map((bit) => textoDe(`mapa/${String(bit)}/numero`))).toEqual(levantados.map(String));
  });

  it('la ficha dice las mismas ramas', () => {
    expect(queEs('primeros')).toContain(`«silla» es el ${String(ramaDe('silla'))}.`);
    expect(queEs('segundos')).toContain(`«silla», la ${String(ramaDe('silla', 1))}.`);
    expect(lamina.omite.join(' ')).toContain(`coincide con «mesa» en la ${String(ramaDe('mesa'))},`);
  });
});

describe('al buscar «silla»', () => {
  it('sale el hash de la palabra, y sus bits están todavía juntos', () => {
    expect(encendidos(1)).toEqual(expect.arrayContaining(['busca', 'crc32', 'hash/0', 'hash/14']));
    expect(encendidos(1).some((id) => id.startsWith('mapa/') || id.startsWith('hueco/'))).toBe(false);
  });

  it('se separan los cinco de abajo, y dan 10', () => {
    expect(encendidos(2)).toEqual(['hash/4', 'hash/3', 'hash/2', 'hash/1', 'hash/0', 'grupo/0']);
    expect(textoDe('grupo/1', estadoDelPaso(BUSCAR, 1))).toBeUndefined();
  });

  it('el 10 lleva a su bit, y a ningún otro', () => {
    expect(encendidos(3).filter((id) => id.startsWith('mapa/'))).toEqual(['mapa/10', 'mapa/10/numero']);
  });

  it('se cuenta el único 1 que hay por debajo, y sale el hueco 1', () => {
    const suyos = encendidos(4);
    expect(suyos.filter((id) => id.startsWith('mapa/'))).toEqual(['mapa/2', 'mapa/2/numero']);
    expect(suyos.filter((id) => id.startsWith('hueco/'))).toEqual(['hueco/1', 'hueco/1/numero']);
    expect(textoDe('cuenta', estadoDelPaso(BUSCAR, 3))).toBe(`un ${textoDe('hueco/1/numero') ?? ''} debajo`);
  });

  it('la clave del hueco es la que se buscaba', () => {
    expect(encendidos(5)).toEqual(expect.arrayContaining(['busca', 'clave/silla', 'valor/silla']));
    expect(textoDe('clave/silla')).toBe(textoDe('busca'));
    expect(textoDe('valor/silla')).toBe('5');
  });
});
