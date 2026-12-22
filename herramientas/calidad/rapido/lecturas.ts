/**
 * De lo que anotó `testigo.ts` mientras corría una prueba, qué cosas pudieron influir en el resultado. Si
 * no se puede saber, la respuesta es «cualquiera», y la prueba se repite en cuanto cambie algo.
 */
import { basename, dirname, relative, sep } from 'node:path';
import { z } from 'zod';
import { TODO } from './arbol.ts';

export type Clase =
  | 'empieza' // un proceso de Node vigilado
  | 'prueba' // de qué archivo de prueba es este diario
  | 'lee'
  | 'escribe'
  | 'programa' // lanza otro proceso
  | 'hilo'
  | 'nativo'; // carga código que no pasa por las funciones de Node

const esquema = z.tuple([
  z.enum(['empieza', 'prueba', 'lee', 'escribe', 'programa', 'hilo', 'nativo']),
  z.string(),
]);
export type Anotacion = readonly [Clase, string];

export function leerDiario(texto: string): readonly Anotacion[] {
  return texto
    .split('\n')
    .filter((linea) => linea !== '')
    .map((linea) => esquema.parse(JSON.parse(linea)));
}

const DEL_SISTEMA = /^\/(?:proc|sys|dev|usr|lib|lib64|bin|sbin|etc|run|opt|var|tmp)(?:\/|$)/u;
/** Lo que se genera a partir del resto. Lo de `dist` y `coverage` sí cuenta: lo escribe otra orden. */
const DERIVADO = /^\.(?:cache|astro)(?:\/|$)/u;

/** Vite y Astro buscan estos en todas las carpetas de encima. No son del proyecto, y en la CI no están. */
const DE_OTRO_PROYECTO = /^(?:(?:package|deno|lerna)\.jsonc?|pnpm-workspace\.yaml)$/u;

/** Todo lo que se dibuja: lo que pudo leer un compilador que no avisa de lo que lee. */
export const INTERFAZ = '*interfaz';
/** Qué archivos hay, sin mirar lo que dicen: de eso depende lo que encuentra `import.meta.glob`. */
export const NOMBRES = '*nombres';

const dentroDe = (ruta: string, carpeta: string): boolean =>
  ruta === carpeta || ruta.startsWith(carpeta.endsWith(sep) ? carpeta : `${carpeta}${sep}`);

const esNode = (programa: string): boolean => /^node(?:js)?$/u.test(basename(programa));
/** Chrome recibe las páginas por la red; un `file:` se busca aparte, en `usaArchivosDelDisco`. */
const esNavegador = (programa: string): boolean => /chrom|headless_shell/u.test(basename(programa));

export interface Lugar {
  readonly raiz: string;
  /** Carpetas fuera del proyecto que tampoco cuentan, como la de los temporales. */
  readonly ajenas: readonly string[];
}

/** La ruta como se anota, relativa si es del proyecto, o `null` si no puede influir. */
function ubicar(recurso: string, { raiz, ajenas }: Lugar): string | null {
  if (dentroDe(recurso, raiz)) {
    const ruta = relative(raiz, recurso);
    return DERIVADO.test(ruta) ? null : ruta;
  }
  // Las carpetas en las que está el proyecto existen siempre. Buscar en ellas no es leerlas.
  if (dentroDe(raiz, recurso)) return null;
  if (DE_OTRO_PROYECTO.test(basename(recurso)) && dentroDe(raiz, dirname(recurso))) return null;
  return DEL_SISTEMA.test(recurso) || ajenas.some((carpeta) => dentroDe(recurso, carpeta)) ? null : recurso;
}

/**
 * Lo que leyó, menos lo que había escrito él antes. Crear una carpeta que ya existe no hace suyo lo que
 * tiene dentro, así que solo cuenta como propia la ruta exacta.
 */
export function leidasEn(diario: readonly Anotacion[], lugar: Lugar): ReadonlySet<string> {
  const leidas = new Set<string>();
  const propias = new Set<string>();
  for (const [clase, recurso] of diario) {
    if (clase === 'escribe') propias.add(recurso);
    if (clase !== 'lee' || propias.has(recurso)) continue;
    const ruta = ubicar(recurso, lugar);
    if (ruta !== null) leidas.add(ruta);
  }
  return leidas;
}

/**
 * Lo mismo que `entradasDe`, con el diario de un proceso que ha lanzado `rapido` y de todos los que lanzó él. El
 * primero que empieza es él mismo, y ninguno de los vigilados lo ha lanzado: si se contara, taparía a uno que no
 * avisó.
 */
export function entradasDesdeElPrimero(
  [primera, ...demas]: readonly Anotacion[],
  lugar: Lugar,
): ReadonlySet<string> {
  return primera?.[0] === 'empieza' ? entradasDe(demas, lugar) : new Set([TODO]);
}

/** Lo que pudo influir en el resultado, o «cualquier cosa» si el proceso hizo algo que no se ve. */
export function entradasDe(diario: readonly Anotacion[], lugar: Lugar): ReadonlySet<string> {
  const nodosLanzados = diario.filter(([clase, recurso]) => clase === 'programa' && esNode(recurso)).length;
  const nodosVigilados = diario.filter(([clase]) => clase === 'empieza').length;
  const haceAlgoQueNoSeVe = diario.some(
    ([clase, recurso]) =>
      clase === 'hilo' || (clase === 'programa' && !esNode(recurso) && !esNavegador(recurso)),
  );
  if (haceAlgoQueNoSeVe || nodosVigilados < nodosLanzados) return new Set([TODO]);

  const nativo = diario.some(([clase]) => clase === 'nativo');
  return new Set([...(nativo ? [INTERFAZ] : []), ...leidasEn(diario, lugar)]);
}
