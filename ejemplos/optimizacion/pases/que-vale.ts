// node que-vale.ts función.ir
// Lo que se sabe de cada nombre, sin mirar los «si» y mirándolos.
import { readFileSync } from 'node:fs';
import { averigua } from './constantes.ts';
import { leer } from './ir.ts';
import { tabla } from './tabla.ts';

const [archivo = ''] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
const [sin, con] = [averigua(funcion, false), averigua(funcion)];
tabla([
  ['', 'por todos los caminos', 'por los que se puede ir'],
  ...[...sin.keys()]
    .filter(
      (nombre) =>
        sin.get(nombre) !== 'varía' || con.get(nombre) !== 'varía',
    )
    .map((nombre) => [
      nombre,
      sin.get(nombre) ?? '',
      con.get(nombre) ?? 'no se llega',
    ]),
]);
