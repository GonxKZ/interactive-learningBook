/**
 * Dónde están los datos de prueba de los visores y cómo se sella cada uno.
 *
 * Las rutas parten de la carpeta desde la que se lanza la construcción o las pruebas, que es siempre la
 * raíz del proyecto: al construir, Astro mueve este código a otra carpeta y `import.meta.url` ya no
 * señalaría aquí.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { esquemaDeManifiesto } from './esquemas.ts';

export const RAIZ_DE_PRUEBAS = join(process.cwd(), 'pruebas', 'visores');
const EJEMPLOS = join(RAIZ_DE_PRUEBAS, 'ejemplos');

/** «muestras/lista» → carpeta del ejemplo. */
export function carpetaDeEjemplo(id: string): string {
  return join(EJEMPLOS, ...id.split('/'));
}

/** Identificadores de todos los ejemplos de prueba: cada carpeta con un manifiesto. */
export function idsDeEjemplos(): readonly string[] {
  return readdirSync(EJEMPLOS)
    .filter((capitulo) => statSync(join(EJEMPLOS, capitulo)).isDirectory())
    .flatMap((capitulo) =>
      readdirSync(join(EJEMPLOS, capitulo))
        .filter(
          (nombre) =>
            statSync(join(EJEMPLOS, capitulo, nombre, 'manifiesto.json'), { throwIfNoEntry: false }) !==
            undefined,
        )
        .map((nombre) => `${capitulo}/${nombre}`),
    )
    .sort();
}

/**
 * SHA-256 del manifiesto y de cada fuente, en el orden del manifiesto. Cada parte va precedida de su
 * nombre y su tamaño, para que mover bytes de un archivo a otro también cambie la huella.
 */
export function huellaDeEjemplo(id: string): string {
  const carpeta = carpetaDeEjemplo(id);
  const manifiesto = readFileSync(join(carpeta, 'manifiesto.json'));
  const { archivos } = esquemaDeManifiesto.parse(JSON.parse(manifiesto.toString('utf8')));
  const hash = createHash('sha256');
  const sellar = (nombre: string, bytes: Buffer): void => {
    hash.update(`${nombre}\0${bytes.length}\0`);
    hash.update(bytes);
  };
  sellar('manifiesto.json', manifiesto);
  for (const archivo of archivos) sellar(archivo, readFileSync(join(carpeta, archivo)));
  return hash.digest('hex');
}
