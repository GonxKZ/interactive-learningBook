// Un optimizador del que no nos fiamos y quien revisa lo que hace cada vez.
import type { Nodo } from './arbol.ts';
import { pon } from './antes.ts';
import { leeSentencias } from './lee.ts';
import { comoSentencia, comoTexto } from './texto.ts';
import { crea, entero } from './valores.ts';

const binaria = (signo: string, a: Nodo, b: Nodo) =>
  crea('binaria', signo, a, b);

// region: optimiza
/** Cuatro atajos. Uno está mal. */
function optimiza(e: Nodo): Nodo {
  const hijos = e.hijos.map(optimiza);
  const [a, b] = hijos;
  if (a === undefined || b === undefined) return { ...e, hijos };
  if (e.texto === '*' && b.texto === '2') return binaria('+', a, a);
  if (e.texto === '/' && b.texto === '1') return a;
  if (e.texto === '-' && comoTexto(a) === comoTexto(b)) return entero(0n);
  const [c, d] = a.hijos;
  if (e.texto === '-' && a.texto === '-' && c && d)
    return binaria('-', c, binaria('-', d, b));
  return { ...e, hijos };
}
// endregion

// region: polinomio
/** Una cuenta como suma de productos, con cuántas veces sale cada uno. */
type Suma = Map<string, bigint>;
function sumaDe(e: Nodo): Suma {
  const [a, b] = e.hijos.map(sumaDe);
  if (e.clase === 'entero')
    return new Map(e.texto === '0' ? [] : [['', BigInt(e.texto)]]);
  if (
    a === undefined ||
    b === undefined ||
    !['+', '-', '*'].includes(e.texto)
  )
    return new Map([[comoTexto(e), 1n]]); // esto no lo entiende, y lo deja
  const total: Suma = new Map();
  const mete = (que: string, n: bigint) =>
    total.set(que, (total.get(que) ?? 0n) + n);
  if (e.texto === '*')
    for (const [p, n] of a)
      for (const [q, m] of b)
        mete(
          [...p.split('·'), ...q.split('·')]
            .filter(Boolean)
            .toSorted()
            .join('·'),
          n * m,
        );
  else {
    for (const [p, n] of a) mete(p, n);
    for (const [q, m] of b) mete(q, e.texto === '-' ? -m : m);
  }
  return new Map([...total].filter(([, n]) => n !== 0n));
}
const escrita = (s: Suma) =>
  JSON.stringify([...s].map(([p, n]) => `${n}${p}`).toSorted());
// endregion

/** Lo que vale cada variable al final, contado con las del principio. */
function finales(ss: Nodo[]): Map<string, Nodo> {
  const van = new Map<string, Nodo>();
  for (const s of ss) {
    let e = s.hijos[0] ?? s;
    // Todas a la vez, para que una no caiga dentro de otra.
    for (const [n] of van) e = pon(e, n, crea('nombre', `${n}'`));
    for (const [n, v] of van) e = pon(e, `${n}'`, v);
    van.set(s.texto, e);
  }
  return van;
}

// region: valida
/** ¿Dejan los dos programas lo mismo en todas las variables? */
function valida(antes: Nodo[], despues: Nodo[]): boolean {
  const [uno, otro] = [finales(antes), finales(despues)];
  return [...uno].every(([nombre, e]) => {
    const suya = otro.get(nombre);
    return (
      suya !== undefined && escrita(sumaDe(e)) === escrita(sumaDe(suya))
    );
  });
}
// endregion

for (const programa of process.argv.slice(2)) {
  const antes = leeSentencias(programa);
  const despues = antes.map((s) => ({
    ...s,
    hijos: s.hijos.map(optimiza),
  }));
  const da = valida(antes, despues) ? 'vale' : 'no lo firma';
  console.log(antes.map(comoSentencia).join(' '));
  console.log(`  ${despues.map(comoSentencia).join(' ').padEnd(38)}${da}`);
}
