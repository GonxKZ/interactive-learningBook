// node tres.ts cuántas   ¿dan el mismo árbol los tres métodos?
import { readFileSync } from 'node:fs';
import { agrupa } from './arbol.ts';
import { expresion } from './expresiones.ts';
import { Lector } from './lector.ts';
import { porNiveles } from './niveles.ts';
import { lee, type Tramo } from './peg.ts';

const gramatica = readFileSync('l.peg', 'utf8');

// region: abstracto
/** Quita del árbol de la PEG los escalones por los que solo se pasa. */
function abstracto(
  texto: string,
  { regla, desde, fin, hijos }: Tramo,
): string {
  const suyo = texto.slice(desde, fin).trim();
  const partes = hijos
    .filter(({ regla: r }) => r !== 'hueco')
    .map((hijo) => abstracto(texto, hijo));
  const [primera, ...resto] = partes;
  if (primera === undefined) return suyo;
  if (regla === 'unario' && resto.length === 1) return `(-${resto[0]})`;
  if (regla === 'sufijo') return [primera, ...resto].join('.');
  let izquierda = primera; // a - b - c llega como a, -, b, -, c
  for (let i = 0; i < resto.length; i += 2)
    izquierda = `(${izquierda} ${resto[i]} ${resto[i + 1]})`;
  return izquierda;
}
// endregion

let semilla = 7;
const azar = (n: number) => {
  semilla = (semilla * 48_271) % 2_147_483_647;
  return semilla % n;
};
function inventa(hondo: number): string {
  const una = () => inventa(hondo - 1);
  const signo = ['+', '-', '*', '/', '%', '++'][azar(6)];
  const caso = hondo === 0 ? azar(2) : azar(7);
  if (caso === 0) return ['a', 'b', 'G', 'dt'][azar(4)] ?? 'a';
  if (caso === 1) return ['1', '0.5', 'p.vy'][azar(3)] ?? '1';
  if (caso === 2) return `(${una()})`;
  if (caso === 3) return `-(${una()})`;
  return `${una()} ${signo} ${una()}`;
}

let iguales = 0;
const cuantas = Number(process.argv[2]);
for (let i = 0; i < cuantas; i++) {
  const texto = inventa(4);
  const { arbol } = lee(gramatica, texto);
  const tres = [
    agrupa(porNiveles(texto)),
    agrupa(expresion(new Lector(texto))),
    arbol?.fin === texto.length ? abstracto(texto, arbol) : 'no encaja',
  ];
  if (new Set(tres).size === 1) iguales += 1;
  else console.log(`${texto}\n  ${tres.join('\n  ')}`);
}
console.log(`expresiones: ${cuantas}, con el mismo árbol: ${iguales}`);
