/**
 * pnpm rayosx [filtro…] [--forzar]
 *
 * Genera las capas que pide el manifiesto de cada `rayosx/<id>/` y las guarda en capas.json: el árbol de Clang,
 * el LLVM IR, el ensamblador, el código máquina y la disposición de los tipos. Cada línea lleva el trozo del
 * código del que sale, sacado de la información de depuración. Solo genera lo que falta o es de otra versión.
 * Con --forzar, también lo que está al día.
 */
import { buscarRayosX } from '#infra/evidencia/rayosx.ts';
import { generarRayosX } from './rayosx/generar.ts';
import { repartir } from './reparto.ts';

const raiz = process.cwd();
await repartir(
  {
    nombre: { uno: 'radiografía', varios: 'radiografías' },
    todos: async () => (await buscarRayosX(raiz)).ids,
    ninguno: { hay: 'No hay ningunos rayos X en rayosx/.', encaja: 'Ningunos rayos X encajan' },
    generar: (entorno, id, forzar) => generarRayosX(entorno, raiz, id, forzar),
  },
  process.argv.slice(2),
);
