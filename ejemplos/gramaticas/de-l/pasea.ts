// node pasea.ts 'expresión' texto   por dónde va cada autómata
import {
  alcanza,
  avanza,
  claseDe,
  determiniza,
  minimiza,
  thompson,
} from './automata.ts';
import { leer } from './expresion.ts';

const [expresion = '', texto = ''] = process.argv.slice(2);
const afn = thompson([['sí', leer(expresion)]]);
const afd = determiniza(afn);
const minimo = minimiza(afd);

let lista = alcanza(afn, [afn.principio]);
let uno: number | null = 0; // el estado del determinista
let otro: number | null = 0; // y el del mínimo

function muestra(letra: string): void {
  const vale = lista.some((e) => afn.finales.has(e)) ? 'sí' : '';
  const celdas = [letra, otro ?? '-', uno ?? '-', vale];
  const [a = '', b = '', c = '', d = ''] = celdas.map(String);
  console.log(
    a.padEnd(7) +
      b.padEnd(8) +
      c.padEnd(14) +
      d.padEnd(7) +
      (lista.join(' ') || 'ninguno'),
  );
}

console.log(
  'letra  mínimo  determinista  acaba  no determinista, en todos a la vez',
);
muestra('');
for (const letra of texto) {
  const clase = claseDe(afd, letra);
  uno = uno === null ? null : (afd.tabla[uno]?.[clase] ?? null);
  otro = otro === null ? null : (minimo.tabla[otro]?.[clase] ?? null);
  lista = avanza(afn, lista, letra.codePointAt(0) ?? 0);
  muestra(letra);
}
