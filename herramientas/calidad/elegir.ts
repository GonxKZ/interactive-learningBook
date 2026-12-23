/** Qué archivos de este árbol hay que mutar y cuánto pesa cada uno. Sin dependencias: lo usa la CI antes de instalar. */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { archivosQueMutar } from './puntuacion.ts';
import type { ArchivoConPeso, Limites } from './reparto.ts';

/** Unas 250 líneas de código dan entre tres y seis minutos de mutación. */
export const LIMITES: Limites = { porParte: 250, maximo: 6 };
/** Para medir de una vez el libro entero o lo que ha entrado en varios días. */
export const LIMITES_DE_TODO: Limites = { porParte: 2500, maximo: 100 };

const lineas = (orden: readonly string[]): readonly string[] =>
  execFileSync('git', ['-c', 'core.quotepath=off', ...orden], { encoding: 'utf8' })
    .split('\n')
    .filter((linea) => linea !== '');

export function mutables(): readonly string[] {
  const existentes = lineas(['ls-files', '--cached', '--others', '--exclude-standard']);
  return archivosQueMutar(existentes, existentes);
}

/**
 * Lo que ha cambiado respecto a `ref`, con lo borrado y con los dos nombres de lo renombrado. En un PR, la CI
 * trabaja sobre la fusión con la rama de destino, y `HEAD^1` es esa rama: la diferencia es justo lo que aporta el
 * PR, aunque salga de otra rama o la haya fusionado varias veces.
 */
export const cambiadosDesde = (ref: string): readonly string[] =>
  lineas(['diff', '--name-only', '--no-renames', `${ref}...HEAD`]);

export function mutablesDesde(ref: string): readonly string[] {
  const existentes = lineas(['ls-files', '--cached', '--others', '--exclude-standard']);
  return archivosQueMutar(cambiadosDesde(ref), existentes);
}

/** Líneas con código: ni vacías ni de comentario. Es una aproximación al número de mutantes. */
export function pesar(ruta: string): ArchivoConPeso {
  const peso = readFileSync(ruta, 'utf8')
    .split('\n')
    .filter((linea) => !/^\s*(?:$|\/\/|\/?\*)/u.test(linea)).length;
  return { ruta, peso };
}
