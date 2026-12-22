/**
 * Junta lo que aporta cada dato y cada capítulo en un único índice.
 *
 * El índice solo guarda conexiones cuyos dos extremos existen: quien lo consulta puede enlazar sin
 * miedo a llevar al lector a una página que no está. Las demás se apartan para quien comprueba el libro.
 */
import { indexarConexiones } from './conexiones.ts';
import type { Conexion, IndiceDeConexiones } from './conexiones.ts';
import { aportacion } from './datos.ts';
import type { Aportacion } from './datos.ts';

export interface Reunion {
  readonly indice: IndiceDeConexiones;
  /** Conexiones con algún extremo que no existe, sin repetir. */
  readonly rotas: readonly Conexion[];
}

export function reunir(aportaciones: readonly Aportacion[]): Reunion {
  const { elementos, conexiones } = aportacion(
    aportaciones.flatMap((una) => una.elementos),
    aportaciones.flatMap((una) => una.conexiones),
  );
  const existen = new Set(elementos);
  const sanas = conexiones.filter(({ desde, hacia }) => existen.has(desde) && existen.has(hacia));
  return {
    indice: indexarConexiones(existen, sanas),
    rotas: conexiones.filter(({ desde, hacia }) => !existen.has(desde) || !existen.has(hacia)),
  };
}
