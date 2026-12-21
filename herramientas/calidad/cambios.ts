/**
 * Qué ha cambiado en una rama: lo que no se ha confirmado más los commits propios de la rama.
 *
 * La base por omisión es el punto del que salió la rama. Git lo apunta al crearla («branch: Created
 * from …»), y se compara con la rama de origen y con `main` por si después se fusionó alguna: gana la
 * más cercana, la que deja menos commits propios.
 */
import { execFileSync } from 'node:child_process';

export interface Estados {
  /** Archivos que existen y han cambiado o son nuevos. */
  readonly presentes: readonly string[];
  readonly borrados: readonly string[];
}

/** Lee `git diff --name-status -z --no-renames`: pares «estado\0ruta\0». Un renombrado llega como D y A. */
export function leerEstados(salida: string): Estados {
  const campos = salida.split('\0');
  const presentes = new Set<string>();
  const borrados = new Set<string>();
  for (let i = 0; i + 1 < campos.length; i += 2) {
    const [estado = '', ruta = ''] = [campos[i], campos[i + 1]];
    if (ruta === '') continue;
    (estado.startsWith('D') ? borrados : presentes).add(ruta);
  }
  return { presentes: [...presentes].sort(), borrados: [...borrados].sort() };
}

export interface Origen {
  readonly commit: string;
  readonly desde: string;
}

const CREACION = /^([0-9a-f]{40})\tbranch: Created from (.+)$/u;

/** La primera entrada del registro de la rama: `git reflog show --format=%H%x09%gs refs/heads/<rama>`. */
export function origenDeLaRama(registro: string): Origen | null {
  const creacion = registro
    .split('\n')
    .map((linea) => CREACION.exec(linea))
    .findLast((encontrada) => encontrada !== null);
  if (creacion === undefined) return null;
  const [, commit = '', desde = ''] = creacion;
  return { commit, desde };
}

/** Por orden de precisión. HEAD no es una rama: es donde estaba quien la creó. */
export function candidatosDeBase(origen: Origen | null): readonly string[] {
  const ramas = origen === null || origen.desde === 'HEAD' ? [] : [origen.desde];
  if (origen !== null && origen.desde !== 'HEAD' && !origen.desde.startsWith('origin/')) {
    ramas.push(`origin/${origen.desde}`);
  }
  const candidatos = [...(origen === null ? [] : [origen.commit]), ...ramas, 'origin/main', 'main'];
  return [...new Set(candidatos)];
}

export interface Base {
  readonly ref: string;
  /** El commit desde el que se cuentan los cambios. */
  readonly base: string;
  /** Commits de la rama que no están en la base. */
  readonly propios: number;
}

export function elegirBase(candidatas: readonly Base[]): Base | null {
  let mejor: Base | null = null;
  for (const candidata of candidatas) {
    if (mejor === null || candidata.propios < mejor.propios) mejor = candidata;
  }
  return mejor;
}

/** Lo mínimo que se le pide a git. Se inyecta para poder probar sin un repositorio. */
export type Git = (argumentos: readonly string[]) => string | null;

/** Ejecutor de git fijado a una carpeta concreta, sin depender de `process.cwd()`. */
export function gitEn(carpeta: string): Git {
  return (argumentos) => {
    try {
      return execFileSync('git', argumentos, {
        cwd: carpeta,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      return null;
    }
  };
}

export const git: Git = gitEn(process.cwd());

function basePara(ejecutar: Git, ref: string): Base | null {
  const base = ejecutar(['merge-base', 'HEAD', ref])?.trim();
  if (base === undefined || base === '') return null;
  const propios = Number(ejecutar(['rev-list', '--count', `${base}..HEAD`])?.trim());
  return Number.isSafeInteger(propios) ? { ref, base, propios } : null;
}

/** `ref` manda si se da; si no, la base más cercana de las candidatas. */
export function buscarBase(ejecutar: Git, ref?: string): Base | null {
  if (ref !== undefined) return basePara(ejecutar, ref);
  const rama = ejecutar(['symbolic-ref', '--quiet', 'HEAD'])?.trim();
  const registro =
    rama === undefined || rama === '' ? null : ejecutar(['reflog', 'show', '--format=%H%x09%gs', rama]);
  const candidatas = candidatosDeBase(registro === null ? null : origenDeLaRama(registro))
    .map((candidata) => basePara(ejecutar, candidata))
    .filter((base) => base !== null);
  return elegirBase(candidatas);
}

/** Cambios desde la base hasta lo que hay en el disco, con lo que aún no está en git. */
export function leerCambios(ejecutar: Git, base: string): Estados {
  const diferencias = leerEstados(ejecutar(['diff', '--name-status', '-z', '--no-renames', base]) ?? '');
  const nuevos = (ejecutar(['ls-files', '--others', '--exclude-standard', '-z']) ?? '')
    .split('\0')
    .filter((ruta) => ruta !== '');
  const presentes = [...new Set([...diferencias.presentes, ...nuevos])].sort();
  const enDisco = new Set(presentes);
  return {
    presentes,
    borrados: diferencias.borrados.filter((ruta) => !enDisco.has(ruta)),
  };
}
