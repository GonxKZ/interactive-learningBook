// Dos maneras de buscar lo mismo, contando el trabajo de cada una.
import { alcanza, avanza, thompson, type Afn } from './automata.ts';
import { leer, type Expresion } from './expresion.ts';

let pasos = 0;

// region: prueba-y-vuelve
/** Prueba un camino. Si no sale bien, vuelve y prueba el siguiente. */
function encaja(
  e: Expresion,
  texto: string,
  i: number,
  sigue: (i: number) => boolean,
): boolean {
  pasos += 1;
  if (e.clase === 'vacia') return sigue(i);
  if (e.clase === 'letra') {
    const letra = texto.codePointAt(i) ?? -1;
    const cabe = e.rangos.some(([a, b]) => a <= letra && letra <= b);
    return cabe && sigue(i + 1);
  }
  if (e.clase === 'seguidas')
    return encaja(e.a, texto, i, (j) => encaja(e.b, texto, j, sigue));
  if (e.clase === 'una-u-otra')
    return encaja(e.a, texto, i, sigue) || encaja(e.b, texto, i, sigue);
  const otraVez = (j: number) => j > i && encaja(e, texto, j, sigue);
  return encaja(e.a, texto, i, otraVez) || sigue(i);
}
// endregion

/** La lista de Thompson, sumando lo que mide en cada letra. */
function conLista(afn: Afn, texto: string): number {
  let estados = alcanza(afn, [afn.principio]);
  let mirados = estados.length;
  for (const letra of texto) {
    estados = avanza(afn, estados, letra.codePointAt(0) ?? 0);
    mirados += estados.length;
  }
  return mirados;
}

const expresion = process.argv[2] ?? '(a+)+b';
const arbol = leer(expresion);
const afn = thompson([['', arbol]]);
console.log(`${expresion} sobre n letras a\n`);
console.log(' n   volviendo atrás   con la lista');
for (const n of [4, 8, 12, 16, 20]) {
  pasos = 0;
  const texto = 'a'.repeat(n);
  encaja(arbol, texto, 0, () => true);
  const [a, b] = [String(pasos), String(conLista(afn, texto))];
  console.log(
    `${String(n).padStart(2)}${a.padStart(18)}${b.padStart(15)}`,
  );
}
