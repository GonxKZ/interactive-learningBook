// node cuenta.ts ['expresión' …]   cuántos estados salen en cada paso
import { determiniza, minimiza, thompson } from './automata.ts';
import { leer } from './expresion.ts';
import { REGLAS } from './reglas.ts';

const pedidas = process.argv.slice(2);
const filas: [nombre: string, ...reglas: [string, string][]][] =
  pedidas.length > 0
    ? pedidas.map((e) => [e, [e, e]])
    : [...REGLAS.map((r): (typeof filas)[0] => [r[0], r])];
if (pedidas.length === 0) filas.push(['todas a la vez', ...REGLAS]);

console.log('no determinista  determinista  mínimo');
for (const [nombre, ...reglas] of filas) {
  const afn = thompson(reglas.map(([clase, e]) => [clase, leer(e)]));
  const afd = determiniza(afn);
  const tamaños = [afn.gratis, afd.tabla, minimiza(afd).tabla];
  const [a = '', b = '', c = ''] = tamaños.map((t) => String(t.length));
  console.log(
    `${a.padStart(15)}${b.padStart(14)}${c.padStart(8)}  ${nombre}`,
  );
}
