import { describe, expect, it } from 'vitest';
import { FUERZAS_DE_L, motorPratt } from '#dominio/lenguaje-l/index.ts';
import { colgar, fuerzasDe } from './perfil.ts';

const leer = (fuente: string) => {
  const { guion, vista } = motorPratt.iniciar({ fuente });
  const nodos = guion.flatMap((suceso) => (suceso.tipo === 'nodo' ? [suceso.nodo] : []));
  const { texto, fichas } = vista;
  const pone = (lugar: number): string => {
    const tramo = fichas[lugar]?.tramo;
    return tramo === undefined ? '' : texto.slice(tramo.inicio.indice, tramo.fin.indice);
  };
  return { fuerzas: fuerzasDe(guion), colgados: colgar(texto, fichas, nodos), pone };
};

describe('fuerzasDe', () => {
  it('da la de cada operador de la tabla, y ninguna a lo demás', () => {
    const { fuerzas, pone } = leer('no -a.b * (2 + 3) == f(1) y c');
    const { infijos, prefijos } = FUERZAS_DE_L;
    expect([...fuerzas].map(([lugar, fuerza]) => [pone(lugar), fuerza])).toEqual([
      ['no', prefijos.no],
      ['-', prefijos['-']],
      ['*', infijos['*'].fuerza],
      ['+', infijos['+'].fuerza],
      ['==', infijos['=='].fuerza],
      ['y', infijos.y.fuerza],
    ]);
  });
});

describe('colgar', () => {
  it('pone cada nodo debajo de la ficha que lo nombra', () => {
    const { colgados, pone } = leer('(a + b) * f(-c).x');
    expect(colgados.map(({ columna, renglon }) => `${pone(columna)} ${renglon}`)).toEqual([
      'a 0',
      'b 0',
      '+ 1',
      'f 0',
      'c 0',
      '- 1',
      '( 2',
      '. 3',
      '* 4',
    ]);
  });

  it.each([
    'no a == b',
    '"a" ++ "b" ++ "c"',
    'P { x: 1, y: a.x } con { x: 2 }',
    '((1)) - (2 - (3))',
    'f(1)(2).g(3)',
    'fn(a: Ent) -> Ent { devuelve a; }',
  ])('no pone dos en la misma, y el padre queda debajo de sus hijos: %s', (fuente) => {
    const { colgados } = leer(fuente);
    const columnas = colgados.map(({ columna }) => columna);
    expect(columnas).not.toContain(-1);
    expect(new Set(columnas).size).toBe(columnas.length);
    const porId = new Map(colgados.map((uno) => [uno.nodo.id, uno]));
    for (const { nodo, renglon } of colgados)
      for (const hijo of nodo.hijos) expect(porId.get(hijo.nodo)?.renglon).toBeLessThan(renglon);
  });
});
