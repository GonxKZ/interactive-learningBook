// node genera.ts gramatica.y [motor.mjs] [metodo] > analizador.mjs
// Escribe un analizador con su tabla, sus acciones y el motor de siempre.
import { readFileSync } from 'node:fs';
import { leeGramatica, type Regla } from './gramatica.ts';
import { haceTabla, METODOS, type Accion } from './tabla.ts';

const [archivo = '', motor = 'motor.mjs', cual = 'lalr'] =
  process.argv.slice(2);
const gramatica = leeGramatica(archivo);
const { acciones, automata, conflictos } = haceTabla(
  gramatica,
  METODOS.find((m) => m === cual) ?? 'lalr',
);
const sinResolver = conflictos.filter((c) => c.por === 'costumbre');
if (sinResolver.length > 0)
  console.error(`${archivo}: ${sinResolver.length} conflictos`);

// region: numeros
/** En la tabla, `7` es «desplaza y ve al 7» y `-3`, «reduce la 3». */
const numero = (accion: Accion): number => {
  if (accion.clase === 'desplaza') return accion.a;
  return accion.clase === 'reduce' ? -accion.regla.numero : 0;
};

/** `$$ = $1 + $3` pasa a ser una función de los valores de la derecha. */
function funcion({ accion }: Regla): string {
  const cuerpo = accion.slice(1, -1).trim() || '$$ = $1;';
  const codigo = cuerpo
    .replaceAll('$$', 'vale')
    .replace(/\$(\d+)/g, (_, n) => `v[${Number(n) - 1}]`);
  return `(v) => { let vale; ${codigo} return vale; }`;
}
// endregion

const objeto = (pares: Iterable<[string, number]>) =>
  JSON.stringify(Object.fromEntries(pares));
const nombres = automata.conjuntos.nombres;
console.log(
  [
    'const REGLAS = [',
    ...gramatica.reglas.map(
      (r) =>
        `  ['${r.de.replace("'", '')}', ${r.partes.length}, ${funcion(r)}],`,
    ),
    '];',
    'const ACCIONES = [',
    ...acciones.map(
      (fila) => `  ${objeto([...fila].map(([f, a]) => [f, numero(a)]))},`,
    ),
    '];',
    'const IR = [',
    ...automata.estados.map(
      ({ pasos }) =>
        `  ${objeto([...pasos].filter(([s]) => nombres.has(s)))},`,
    ),
    '];',
    '',
    readFileSync(motor, 'utf8'),
    gramatica.programa,
  ].join('\n'),
);
