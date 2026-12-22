/**
 * Una foto del proyecto: qué archivos hay y la huella de lo que tiene cada uno. Dos fotos con las mismas
 * huellas son el mismo código, esté en la rama o en el árbol de trabajo que esté.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, readlinkSync, statSync } from 'node:fs';
import type { Stats } from 'node:fs';
import { isAbsolute, join, posix } from 'node:path';

export interface Arbol {
  readonly raiz: string;
  /** Lo versionado y lo nuevo sin versionar, con su huella. Lo que git ignora no está. */
  readonly huellas: ReadonlyMap<string, string>;
  /** Los nombres de lo que hay dentro de cada carpeta que tiene algo de lo anterior. */
  readonly carpetas: ReadonlyMap<string, ReadonlySet<string>>;
  /** Cambia si cambia cualquier archivo, el commit o lo que git tiene preparado. */
  readonly todo: string;
}

/** Una huella de varios trozos. El separador impide que «ab» + «c» valga lo mismo que «a» + «bc». */
export function resumir(trozos: Iterable<string | Uint8Array>): string {
  const huella = createHash('sha256');
  for (const trozo of trozos) {
    huella.update(String(trozo.length)).update('\0').update(trozo).update('\0');
  }
  return huella.digest('hex').slice(0, 40);
}

const git = (raiz: string, argumentos: readonly string[]): string =>
  execFileSync('git', argumentos, {
    cwd: raiz,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });

const ausente = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR');

function contenido(ruta: string, estado: Stats): string {
  if (estado.isDirectory()) return resumir(['carpeta', ...readdirSync(ruta).sort()]);
  if (estado.isFile()) return resumir(['archivo', readFileSync(ruta)]);
  return 'otra-cosa';
}

/** Lo que hay ahora mismo en esa ruta del disco, sea un archivo, una carpeta, un enlace o nada. */
export function huellaEnDisco(ruta: string): string {
  try {
    const estado = lstatSync(ruta);
    if (estado.isSymbolicLink()) {
      // Quien lee un enlace lee lo que hay al otro lado.
      const destino = statSync(ruta, { throwIfNoEntry: false });
      return resumir([
        'enlace',
        readlinkSync(ruta),
        destino === undefined ? 'roto' : contenido(ruta, destino),
      ]);
    }
    return contenido(ruta, estado);
  } catch (error) {
    if (ausente(error)) return 'ausente';
    throw error;
  }
}

/** Si alguien ha escrito ahí desde ese instante, aunque haya dejado lo mismo. */
export const tocadoDesde = (ruta: string, instante: number): boolean =>
  (lstatSync(ruta, { throwIfNoEntry: false })?.ctimeMs ?? 0) >= instante;

function agruparPorCarpeta(rutas: Iterable<string>): ReadonlyMap<string, ReadonlySet<string>> {
  const carpetas = new Map<string, Set<string>>();
  for (const ruta of rutas) {
    for (let hija = ruta; hija !== '.'; hija = posix.dirname(hija)) {
      const carpeta = posix.dirname(hija);
      const dentro = carpetas.get(carpeta) ?? new Set<string>();
      dentro.add(posix.basename(hija));
      carpetas.set(carpeta, dentro);
    }
  }
  return carpetas;
}

export function leerArbol(raiz: string): Arbol {
  const huellas = new Map<string, string>();
  const rutas = git(raiz, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0');
  for (const ruta of [...new Set(rutas)].sort()) {
    if (ruta === '') continue;
    const huella = huellaEnDisco(join(raiz, ruta));
    if (huella !== 'ausente') huellas.set(ruta, huella);
  }
  const todo = resumir([
    ...[...huellas].flat(),
    git(raiz, ['log', '-1', '--format=%H']),
    git(raiz, ['diff', '--cached', '--name-status', '--no-renames']),
  ]);
  return { raiz, huellas, carpetas: agruparPorCarpeta(huellas.keys()), todo };
}

/** Lo que se anota de una comprobación que podría depender de cualquier cosa. */
export const TODO = '*';

/**
 * La huella de una ruta, relativa a la raíz o absoluta si está fuera. De una carpeta del proyecto cuentan
 * los nombres que conoce git: un temporal olvidado en ella no cambia nada.
 */
export function huellaDe(arbol: Arbol, ruta: string): string {
  if (ruta === TODO) return arbol.todo;
  const conocida = arbol.huellas.get(ruta);
  if (conocida !== undefined) return conocida;
  const dentro = arbol.carpetas.get(ruta === '' ? '.' : ruta);
  if (dentro !== undefined) return resumir(['carpeta', ...[...dentro].sort()]);
  return huellaEnDisco(isAbsolute(ruta) ? ruta : join(arbol.raiz, ruta));
}

/** Una sola huella para un grupo de rutas: qué rutas son y qué hay en cada una. */
export function huellaDeGrupo(arbol: Arbol, rutas: Iterable<string>): string {
  return resumir([...new Set(rutas)].sort().flatMap((ruta) => [ruta, huellaDe(arbol, ruta)]));
}
