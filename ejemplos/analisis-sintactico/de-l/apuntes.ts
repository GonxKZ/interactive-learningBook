// node apuntes.ts gramatica.peg texto regla,regla…
// La memoria de una lectura. En cada casilla, hasta dónde llega la regla
// si se empieza en esa letra, y una raya si no encaja.
import { readFileSync } from 'node:fs';
import { lee } from './peg.ts';

const [archivo = '', texto = '', cuales = ''] = process.argv.slice(2);
const { memoria, llamadas } = lee(readFileSync(archivo, 'utf8'), texto);
const fila = (nombre: string, casillas: string[]) =>
  console.log(
    nombre.padEnd(9) + casillas.map((c) => c.padStart(3)).join(''),
  );

fila('', [...texto]);
fila(
  '',
  [...texto].map((_, i) => String(i)),
);
for (const regla of cuales.split(','))
  fila(
    regla,
    [...texto].map((_, i) => {
      const trozo = memoria.get(`${regla} ${i}`);
      if (trozo === undefined) return '';
      return trozo === null ? '-' : String(trozo.fin);
    }),
  );
console.log(`\nllamadas: ${llamadas}`);
