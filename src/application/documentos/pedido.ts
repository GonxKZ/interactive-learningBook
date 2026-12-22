/**
 * Lo que pide una dirección a un servidor de archivos. Se decodifica una sola vez y solo pasa si queda una
 * ruta que no puede salir de su carpeta; cualquier otra cosa, por rara que sea, es `null`.
 */
import { esRutaSegura } from '#dominio/catalogo/coherencia.ts';

export interface Pedido {
  /** Relativa a la raíz de lo que se sirve y sin barra final. Vacía si se pide la portada. */
  readonly ruta: string;
  /** Si la dirección acaba en barra. */
  readonly carpeta: boolean;
  /** Con su interrogación, o vacía. */
  readonly consulta: string;
}

function decodificar(texto: string): string | null {
  try {
    return decodeURIComponent(texto);
  } catch {
    return null;
  }
}

export function leerPedido(direccion: string): Pedido | null {
  const corte = direccion.indexOf('?');
  const camino = corte === -1 ? direccion : direccion.slice(0, corte);
  const consulta = corte === -1 ? '' : direccion.slice(corte);
  if (camino === '/') return { ruta: '', carpeta: true, consulta };
  if (!camino.startsWith('/')) return null;
  const carpeta = camino.endsWith('/');
  // Tramo a tramo: así una barra codificada no parte un nombre en dos.
  const tramos = camino
    .slice(1, carpeta ? -1 : undefined)
    .split('/')
    .map(decodificar);
  if (tramos.some((tramo) => tramo === null || tramo.includes('/'))) return null;
  const ruta = tramos.join('/');
  return esRutaSegura(ruta) ? { ruta, carpeta, consulta } : null;
}

/**
 * El documento de la biblioteca que se pide, por su ruta, o `null` si se pide otra cosa. `base` es la
 * dirección de la que cuelga el libro, con barra final o sin ella. Una dirección acabada en barra pide una
 * carpeta, y las carpetas no se enseñan: es un documento que no existe.
 */
export function documentoPedido({ ruta, carpeta }: Pedido, base: string): string | null {
  const inicio = `${base.replace(/\/$/u, '')}/documentos/`.slice(1);
  if (!ruta.startsWith(inicio)) return null;
  return carpeta ? `${ruta.slice(inicio.length)}/` : ruta.slice(inicio.length);
}

/**
 * Si la cabecera `Host` nombra esta máquina. Una página de fuera puede hacer que su dominio resuelva a
 * 127.0.0.1 y pedir documentos como si fueran suyos; al mirar el nombre que trae, se queda sin nada.
 */
export function esAnfitrionLocal(anfitrion: string | undefined, puerto: number): boolean {
  const nombre = anfitrion?.toLowerCase();
  return ['127.0.0.1', 'localhost'].some(
    (local) => nombre === `${local}:${puerto}` || (puerto === 80 && nombre === local),
  );
}

/** Lo que el navegador cuenta de quién ha hecho que se pida algo. Una página no puede escribir estas cabeceras. */
export interface Procedencia {
  readonly origin?: string | undefined;
  readonly 'sec-fetch-site'?: string | undefined;
  readonly 'sec-fetch-dest'?: string | undefined;
}

/**
 * Si lo pide el lector o el propio libro. Otro sitio puede traer al lector con un enlace y nada más: ni pedir
 * algo desde un programa, ni meterlo en un marco, en una imagen o en un `script`. `anfitrion` es la cabecera
 * `Host`, ya comprobada. Quien no manda ninguna de estas cabeceras no es una página: es `curl` o un lector de PDF.
 */
export function loPideElLibro(cabeceras: Procedencia, anfitrion: string): boolean {
  const { origin, 'sec-fetch-site': sitio, 'sec-fetch-dest': destino } = cabeceras;
  if (origin !== undefined && origin.toLowerCase() !== `http://${anfitrion}`.toLowerCase()) return false;
  return sitio === undefined || sitio === 'same-origin' || sitio === 'none' || destino === 'document';
}
