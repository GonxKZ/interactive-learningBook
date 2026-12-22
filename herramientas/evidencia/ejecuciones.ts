/**
 * pnpm ejecuciones [filtro…] [--forzar]
 *
 * Sigue con un depurador los ejemplos cuyo manifiesto tiene la clave «ejecucion» y guarda ejecucion.json a su
 * lado: en cada línea, los marcos, los bloques dinámicos, los punteros y lo escrito hasta entonces. Solo graba
 * lo que falta o es de otra versión. Con --forzar, también lo que está al día.
 */
import { rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { leerEjemplo } from '#infra/evidencia/carpetas.ts';
import { grabarEjecucion, prepararRegistro } from './grabar.ts';
import { repartir } from './reparto.ts';

const raiz = process.cwd();

/** Un manifiesto ilegible también cuenta: si no, su error no se vería. */
async function pideEjecucion(id: string): Promise<boolean> {
  const lectura = await leerEjemplo(raiz, id);
  return !lectura.bien || lectura.carpeta.manifiesto.ejecucion !== undefined;
}

const registro = await prepararRegistro();
try {
  await repartir(
    {
      nombre: { uno: 'ejecución', varios: 'ejecuciones' },
      cuales: 'cuyo manifiesto pida una ejecución',
      elegir: async (ids) => {
        const piden = await Promise.all(ids.map(pideEjecucion));
        return ids.filter((_, indice) => piden[indice] === true);
      },
      generar: (entorno, id, forzar) => grabarEjecucion({ entorno, registro }, raiz, id, forzar),
    },
    process.argv.slice(2),
  );
} finally {
  await rm(dirname(registro), { recursive: true, force: true });
}
