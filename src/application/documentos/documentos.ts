/**
 * Los documentos de la biblioteca que se pueden abrir desde el libro, y cómo se entrega cada formato.
 *
 * Solo se abren en la máquina de quien los tiene. Una página guardada de otro sitio puede traer programas:
 * se enseña aislada, sin ejecutarlos y sin conectarse a ninguna parte.
 */
import type { Acceso, ArchivoLocal, Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';

const NO_SE_SIRVEN: ReadonlySet<Acceso> = new Set(['documento-de-origen', 'referencia-comercial']);

/** Por su ruta en la biblioteca. Una ruta que no está aquí no se sirve, exista o no el archivo. */
export function documentosLegibles(
  recursos: ReadonlyMap<IdRecurso, Recurso>,
): ReadonlyMap<string, ArchivoLocal> {
  return new Map(
    [...recursos.values()].flatMap(({ archivo, acceso }): readonly [string, ArchivoLocal][] =>
      archivo === null || NO_SE_SIRVEN.has(acceso) ? [] : [[archivo.ruta, archivo]],
    ),
  );
}

export interface Presentacion {
  readonly tipo: string;
  /** Si se guarda en lugar de abrirse en el navegador. */
  readonly descarga: boolean;
  /** `Content-Security-Policy`. */
  readonly politica: string;
}

const SIN_MARCOS_AJENOS = "frame-ancestors 'self'";
const NADA = `default-src 'none'; base-uri 'none'; form-action 'none'; ${SIN_MARCOS_AJENOS}`;
/** Los enlaces a otros sitios se abren en una pestaña normal, no en otra aislada. */
const AISLADA = 'sandbox allow-popups allow-popups-to-escape-sandbox';

const TEXTO: Presentacion = {
  tipo: 'text/plain; charset=utf-8',
  descarga: false,
  politica: `sandbox; ${NADA}`,
};
const descargar = (tipo: string): Presentacion => ({ tipo, descarga: true, politica: `sandbox; ${NADA}` });

const PRESENTACIONES: ReadonlyMap<string, Presentacion> = new Map([
  // El visor de PDF del navegador no se abre dentro de un `sandbox`. No ejecuta nada de esta dirección.
  ['pdf', { tipo: 'application/pdf', descarga: false, politica: SIN_MARCOS_AJENOS }],
  [
    'html',
    {
      tipo: 'text/html',
      descarga: false,
      politica: `${AISLADA}; ${NADA}; img-src data:; font-src data:; style-src 'unsafe-inline'`,
    },
  ],
  ...['md', 'txt', 'c', 'h', 'py', 'rst', 'adoc'].map((formato): [string, Presentacion] => [formato, TEXTO]),
  ['epub', descargar('application/epub+zip')],
  ['pptx', descargar('application/vnd.openxmlformats-officedocument.presentationml.presentation')],
  ['zip', descargar('application/zip')],
  ['tgz', descargar('application/gzip')],
  ['tar.bz2', descargar('application/x-bzip2')],
]);

export function presentacionDe(formato: string): Presentacion {
  return PRESENTACIONES.get(formato) ?? descargar('application/octet-stream');
}

/**
 * Juego de caracteres de una página guardada. Si sus bytes son UTF-8 correcto, lo es, diga lo que diga la
 * página: un texto antiguo con tildes no lo cumple por casualidad. Si no, `null`, y decide lo que declare.
 */
export function juegoDeCaracteres(bytes: Uint8Array): 'utf-8' | null {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return 'utf-8';
  } catch {
    return null;
  }
}
