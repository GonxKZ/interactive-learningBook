/**
 * Mide en la GPU lo que CUDA no promete: quién gana cuando varios carriles escriben en el mismo sitio, en qué orden
 * van los atómicos, qué rama se recorre antes y cuánto cuesta separarse. Lo guarda en `orden.json`.
 *
 *     node pruebas/lab12/simt/orden.ts
 */
import { compilar, ejecutar, guardar, herramientas, huella } from '../comun/gpu.ts';

const FUENTE = new URL('./orden.cu', import.meta.url);
const OPCIONES = ['-O3', '-std=c++20', '-arch=sm_89'];

const filas = ejecutar(compilar(FUENTE, OPCIONES), '')
  .trimEnd()
  .split('\n')
  .map((linea) => linea.split(' '));

/** Los números de una medida, o los de cada una de las que empiezan igual. */
const de = (medida: string): readonly number[] =>
  filas
    .find(([nombre]) => nombre === medida)
    ?.slice(1)
    .map(Number) ?? [];
const deCada = (medida: string): Record<string, readonly number[]> =>
  Object.fromEntries(
    filas.flatMap(([nombre, cual = '', ...numeros]) =>
      nombre === medida ? [[cual, numeros.map(Number)]] : [],
    ),
  );

await guardar(new URL('./orden.json', import.meta.url), {
  herramientas: herramientas(),
  opciones: OPCIONES,
  huella: huella(FUENTE),
  choques: deCada('choques'),
  atomicos: de('atomicos'),
  ramas: deCada('ramas'),
  vueltas: de('vueltas'),
});
