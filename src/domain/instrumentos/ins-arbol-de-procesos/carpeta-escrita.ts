/** Los archivos de la carpeta escritos en papel, uno por renglón: el nombre, dos puntos y sus líneas separadas por barras. */
import type { Archivo } from './maquina.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const ARCHIVOS_COMO_MUCHO = 3;
const LINEAS_COMO_MUCHO = 8;
const LETRAS_COMO_MUCHO = 12;

export const escribirCarpeta = (archivos: readonly Archivo[]): string =>
  archivos.map(({ nombre, lineas }) => `${nombre}: ${lineas.join(' / ')}`.trim()).join('\n');

function leerRenglon(renglon: string): Archivo | { readonly error: string } {
  const corte = renglon.indexOf(':');
  const nombre = (corte === -1 ? renglon : renglon.slice(0, corte)).trim();
  if (!/^[\w.-]+$/u.test(nombre) || nombre.length > LETRAS_COMO_MUCHO)
    return {
      error: `«${literal(nombre)}» no vale como nombre. Son ${String(LETRAS_COMO_MUCHO)} letras, cifras, puntos o guiones como mucho.`,
    };
  const lineas =
    corte === -1
      ? []
      : renglon
          .slice(corte + 1)
          .split('/')
          .map((linea) => linea.trim())
          .filter((linea) => linea !== '');
  if (lineas.length > LINEAS_COMO_MUCHO)
    return { error: `En \`${nombre}\` caben ${String(LINEAS_COMO_MUCHO)} líneas como mucho.` };
  const larga = lineas.find((linea) => linea.length > LETRAS_COMO_MUCHO);
  if (larga !== undefined)
    return {
      error: `«${literal(larga)}» es demasiado larga. Caben ${String(LETRAS_COMO_MUCHO)} letras por línea.`,
    };
  return { nombre, lineas };
}

export function leerCarpeta(texto: string): readonly Archivo[] | { readonly error: string } {
  const renglones = texto.split('\n').filter((renglon) => renglon.trim() !== '');
  if (renglones.length > ARCHIVOS_COMO_MUCHO)
    return { error: `Caben ${String(ARCHIVOS_COMO_MUCHO)} archivos como mucho.` };
  const archivos: Archivo[] = [];
  for (const renglon of renglones) {
    const leido = leerRenglon(renglon);
    if ('error' in leido) return leido;
    if (archivos.some(({ nombre }) => nombre === leido.nombre))
      return { error: `Hay dos archivos que se llaman \`${leido.nombre}\`.` };
    archivos.push(leido);
  }
  return archivos;
}
