// node frases.ts cuantas regla gramatica.ebnf …
// Escribe frases al azar con una gramática y busca una con dos árboles.
import { readFileSync } from 'node:fs';
import {
  arbolesDe,
  dibuja,
  largosMinimos,
  type Ficha,
} from './arboles.ts';
import { leerEbnf, type Parte } from './ebnf.ts';

const [cuantas = '', regla = '', ...archivos] = process.argv.slice(2);
const gramatica = leerEbnf(
  archivos.map((a) => readFileSync(a, 'utf8')).join('\n'),
);

const largo = largosMinimos(gramatica);
const HONDO = 14;

let semilla = 2026;
const azar = (n: number): number => {
  semilla = (semilla * 48271) % 2147483647;
  return semilla % n;
};
const UNA: Record<string, string> = {
  NOMBRE: 'aby', // `y` también es un nombre
  NUMERO: '12',
  ENTERO: '12',
  REAL: '3',
  TEXTO: '"',
};

// region: escribe
/** Sigue la regla y, donde hay que elegir, elige al azar. */
function escribe(parte: Parte, hondo: number): Ficha[] {
  if (parte.clase === 'ficha') return [{ clase: '', texto: parte.texto }];
  if (parte.clase === 'nombre') {
    const dentro = gramatica.get(parte.nombre);
    if (dentro !== undefined) return escribe(dentro, hondo + 1);
    const letras = UNA[parte.nombre] ?? '?';
    const texto = letras[azar(letras.length)] ?? '?';
    return [{ clase: parte.nombre, texto }];
  }
  if (parte.clase === 'seguidas')
    return [...escribe(parte.a, hondo), ...escribe(parte.b, hondo)];
  const poco = hondo > HONDO; // a partir de aquí, lo más corto
  if (parte.clase === 'una-de') {
    const orden = parte.partes.toSorted((a, b) => largo(a) - largo(b));
    const elegida = orden[poco ? 0 : azar(orden.length)];
    return elegida ? escribe(elegida, hondo) : [];
  }
  const veces = poco ? 0 : azar(parte.clase === 'opcional' ? 2 : 3);
  return Array.from({ length: veces }, () =>
    escribe(parte.dentro, hondo),
  ).flat();
}
// endregion

const inicio: Parte = { clase: 'nombre', nombre: regla };
let [hechas, dobles] = [0, 0];
let corta: Ficha[] | null = null;
while (hechas < Number(cuantas)) {
  const frase = escribe(inicio, 0);
  if (frase.length > 30) continue;
  hechas += 1;
  const { cuantos } = arbolesDe(gramatica, regla, frase);
  if (cuantos === 0n) throw new Error(frase.map((f) => f.texto).join(' '));
  if (cuantos === 1n) continue;
  dobles += 1;
  if (corta === null || frase.length < corta.length) corta = frase;
}
console.log(`frases: ${hechas}, con más de un árbol: ${dobles}`);
if (corta !== null) {
  console.log(`la más corta: ${corta.map((f) => f.texto).join(' ')}`);
  for (const arbol of arbolesDe(gramatica, regla, corta).arboles)
    console.log(`\n${dibuja(arbol)}`);
}
