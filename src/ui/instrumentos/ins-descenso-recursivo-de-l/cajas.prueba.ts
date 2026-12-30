import { describe, expect, it } from 'vitest';
import { motorDescensoRecursivo, PROGRAMAS } from '#dominio/lenguaje-l/index.ts';
import { encajar } from './cajas.ts';
import type { Renglon, Trozo } from './cajas.ts';

const preparar = (fuente: string) => {
  const { guion, vista } = motorDescensoRecursivo.iniciar({ fuente });
  const nodos = guion.flatMap((suceso) => (suceso.tipo === 'nodo' ? [suceso.nodo] : []));
  return { nodos, fichas: vista.fichas, renglones: encajar(vista.texto, vista.fichas, nodos) };
};
const aplanar = (renglones: readonly Renglon[]): readonly Trozo[] =>
  renglones.flat().flatMap((trozo) => [trozo, ...(trozo.clase === 'caja' ? aplanar(trozo.renglones) : [])]);
/** Cada renglón como se lee, con las cajas entre corchetes. */
const escribir = (renglones: readonly Renglon[]): readonly string[] =>
  renglones.map((renglon) =>
    renglon
      .map((trozo, i) => {
        const espacio = trozo.separado && i > 0 ? ' ' : '';
        return `${espacio}${trozo.clase === 'caja' ? `[${escribir(trozo.renglones).join('|')}]` : trozo.texto}`;
      })
      .join(''),
  );

describe('encajar', () => {
  it('mete cada nodo en el de fuera, y un bloque va en sus renglones', () => {
    const { renglones } = preparar('fn f(a: Ent) {\n    # nada\n    si a < 2 {\n        g(-a);\n    }\n}\n');
    expect(escribir(renglones)).toEqual([
      '[[fn f([a: [Ent]])|[{|# nada|[si [[a] < [2]]|[{|[[[g]([-[a]])];]|}]]|}]]]',
    ]);
  });

  it('deja fuera lo que no es de ningún nodo', () => {
    expect(escribir(preparar('# uno\nfn f() {} # dos\n# tres\n').renglones)).toEqual([
      '# uno',
      '[[fn f() [{}]]] # dos',
      '# tres',
    ]);
  });

  it.each(Object.entries(PROGRAMAS))(
    'en %s están todas las fichas en orden, y una caja por nodo',
    (_, fuente) => {
      const { nodos, fichas, renglones } = preparar(fuente);
      const todos = aplanar(renglones);
      expect(todos.flatMap((uno) => (uno.clase === 'ficha' ? [uno.numero] : []))).toEqual(
        fichas.slice(0, -1).map((_ficha, i) => i),
      );
      const cajas = todos.flatMap((uno) => (uno.clase === 'caja' ? [uno.id] : []));
      expect(cajas.toSorted((a, b) => a - b)).toEqual(nodos.map(({ id }) => id).toSorted((a, b) => a - b));
    },
  );

  it.each(['fn f( { a = ; }', 'regla r(p: Num -> Num { devuelve p }', '}', 'sea = 3; fn f() { si }'])(
    'con un programa mal escrito tampoco pierde ninguna ficha: %s',
    (fuente) => {
      const { fichas, renglones } = preparar(fuente);
      expect(aplanar(renglones).flatMap((uno) => (uno.clase === 'ficha' ? [uno.numero] : []))).toEqual(
        fichas.slice(0, -1).map((_ficha, i) => i),
      );
    },
  );
});
