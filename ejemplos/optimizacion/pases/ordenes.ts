// node ordenes.ts función.ir argumentos…
// Lo que se ejecuta después de aplicar los pases en cada orden posible.
import { readFileSync } from 'node:fs';
import { ejecuta } from './ejecuta.ts';
import { leer } from './ir.ts';
import { PASES, pasa } from './pases.ts';
import { tabla } from './tabla.ts';

const [archivo = '', ...numeros] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));

function ordenes(quedan: string[]): string[][] {
  if (quedan.length === 0) return [[]];
  return quedan.flatMap((uno) =>
    ordenes(quedan.filter((otro) => otro !== uno)).map((resto) => [
      uno,
      ...resto,
    ]),
  );
}

const porCuantas = new Map<number, string[][]>();
for (const orden of ordenes(PASES)) {
  const { instrucciones } = ejecuta(
    orden.reduce(pasa, funcion),
    numeros.map(BigInt),
  );
  const iguales = porCuantas.get(instrucciones) ?? [];
  porCuantas.set(instrucciones, [...iguales, orden]);
}
tabla([
  ['ejecutadas', 'órdenes', 'uno de ellos'],
  ...[...porCuantas]
    .sort(([a], [b]) => a - b)
    .map(([cuantas, suyos]) => [
      String(cuantas),
      String(suyos.length),
      suyos[0]?.join(', ') ?? '',
    ]),
]);
