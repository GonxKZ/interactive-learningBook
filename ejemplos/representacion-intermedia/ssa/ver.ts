// node ver.ts qué-enseñar función.ir [argumentos]
import { readFileSync } from 'node:fs';
import { enSsaDeBraun } from './braun.ts';
import { seguras, supuestas, sustituir } from './constantes.ts';
import { ejecuta } from './ejecuta.ts';
import { dominadores, fronteras, ordenar } from './grafo.ts';
import { predecesores, sucesores, type Vuelta } from './grafo.ts';
import { escribir, leer, type Funcion } from './ir.ts';
import { conParametros } from './parametros.ts';
import { quitarDeprisa, quitarPhis } from './salir.ts';
import { enSsa } from './ssa.ts';

const [que = '', archivo = '', ...numeros] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));
const { bloques } = funcion;

function tabla(filas: string[][]): void {
  const anchos = (filas[0] ?? []).map((_, columna) =>
    Math.max(...filas.map((fila) => (fila[columna] ?? '').length)),
  );
  for (const fila of filas) {
    const casillas = fila.map((c, i) => c.padEnd(anchos[i] ?? 0));
    console.log(casillas.join('  ').trimEnd());
  }
}

const podada = enSsa(funcion, 'podada');
const FORMAS: Record<string, () => Funcion> = {
  bloques: () => funcion,
  minima: () => enSsa(funcion, 'minima'),
  podada: () => podada,
  braun: () => enSsaDeBraun(funcion),
  constantes: () => sustituir(podada, seguras(podada)),
  supuestas: () => sustituir(podada, supuestas(podada)),
  'sin-phi-deprisa': () => quitarDeprisa(funcion),
  'sin-phi': () => quitarPhis(funcion),
};

const orden = ordenar(bloques);
const llegan = predecesores(bloques);
if (que === 'flujo')
  tabla([
    ['bloque', 'se llega desde', 'sigue en'],
    ...bloques.map(({ nombre, final }) => [
      nombre,
      llegan.get(nombre)?.join(', ') || '-',
      sucesores(final).join(', ') || '-',
    ]),
  ]);
else if (que === 'dominadores') {
  const vueltas: Vuelta[] = [];
  dominadores(orden, llegan, (vuelta) => vueltas.push(vuelta));
  tabla([
    ['bloque', ...vueltas.map((_, i) => `vuelta ${i + 1}`)],
    ...orden
      .slice(1)
      .map((b) => [b, ...vueltas.map((v) => v.get(b) ?? '-')]),
  ]);
} else if (que === 'frontera') {
  const inmediato = dominadores(orden, llegan);
  tabla([
    ['bloque', 'dominador inmediato', 'frontera'],
    ...[...fronteras(orden, llegan, inmediato)].map(([bloque, suya]) => [
      bloque,
      bloque === orden[0] ? '-' : (inmediato.get(bloque) ?? '-'),
      [...suya].join(', ') || '-',
    ]),
  ]);
} else if (que === 'valores')
  tabla([
    ['n', 'con phi', 'deprisa', 'bien'],
    ...numeros.map((n) =>
      [funcion, quitarDeprisa(funcion), quitarPhis(funcion)].reduce(
        (fila, forma) => [...fila, String(ejecuta(forma, [Number(n)]))],
        [n],
      ),
    ),
  ]);
else if (que === 'parametros') console.log(conParametros(podada));
else if (que === 'iguales') {
  // Todas las formas, y también después de quitarles las phi.
  const formas = [enSsa(funcion, 'minima'), podada];
  formas.push(enSsaDeBraun(funcion));
  formas.push(...formas.map(quitarPhis));
  const hasta = Number(numeros[0] ?? 0);
  let distintos = 0;
  for (let n = 0; n <= hasta; n += 1)
    for (const forma of formas)
      if (ejecuta(forma, [n]) !== ejecuta(funcion, [n])) distintos += 1;
  console.log(
    `${formas.length} formas, de 0 a ${hasta}: ${distintos} distintos`,
  );
} else console.log(escribir((FORMAS[que] ?? (() => funcion))()));
