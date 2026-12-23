/**
 * La línea que escribe el lector, partida como la parte un intérprete de órdenes: órdenes separadas por
 * `|`, y dentro de cada una sus palabras y adónde van su entrada y su salida.
 *
 * Solo entiende `|`, `<` y `>`. No hay comillas, variables ni comodines.
 */
export interface OrdenSimple {
  /** El programa y sus argumentos, sin las redirecciones: el programa nunca llega a verlas. */
  readonly palabras: readonly string[];
  readonly entrada: string | null;
  readonly salida: string | null;
}

export type LineaLeida =
  | { readonly valida: true; readonly ordenes: readonly OrdenSimple[] }
  | { readonly valida: false; readonly motivo: string };

const MAXIMO_DE_ORDENES = 4;

const partir = (texto: string): readonly string[] => texto.match(/>>|[|<>&;]|[^\s|<>&;]+/gu) ?? [];

const rechazar = (motivo: string): LineaLeida => ({ valida: false, motivo });

type OrdenLeida = OrdenSimple | { readonly motivo: string };

function leerUna(piezas: readonly string[]): OrdenLeida {
  const palabras: string[] = [];
  const archivos: Record<'<' | '>', string | null> = { '<': null, '>': null };
  let espera: '<' | '>' | null = null;
  for (const pieza of piezas) {
    if (pieza === '<' || pieza === '>') {
      if (espera !== null) break;
      espera = pieza;
    } else if (espera === null) {
      palabras.push(pieza);
    } else {
      archivos[espera] = pieza;
      espera = null;
    }
  }
  if (espera !== null) return { motivo: `Falta el nombre del archivo detrás de \`${espera}\`.` };
  if (palabras.length === 0) return { motivo: 'Hay una redirección sin ninguna orden que la use.' };
  return { palabras, entrada: archivos['<'], salida: archivos['>'] };
}

export function leerOrden(texto: string): LineaLeida {
  const piezas = partir(texto);
  if (piezas.length === 0) return rechazar('No hay ninguna orden escrita.');
  const rara = piezas.find((pieza) => pieza === '&' || pieza === ';' || pieza === '>>');
  if (rara !== undefined) return rechazar(`Este instrumento no sabe qué hacer con \`${rara}\`.`);

  const trozos: string[][] = [[]];
  for (const pieza of piezas) {
    if (pieza === '|') trozos.push([]);
    else trozos.at(-1)?.push(pieza);
  }
  if (trozos.some((trozo) => trozo.length === 0)) return rechazar('Falta una orden a un lado de `|`.');
  if (trozos.length > MAXIMO_DE_ORDENES)
    return rechazar('Este instrumento sigue como mucho cuatro órdenes a la vez.');

  const ordenes: OrdenSimple[] = [];
  for (const trozo of trozos) {
    const orden = leerUna(trozo);
    if ('motivo' in orden) return rechazar(orden.motivo);
    ordenes.push(orden);
  }
  return { valida: true, ordenes };
}
