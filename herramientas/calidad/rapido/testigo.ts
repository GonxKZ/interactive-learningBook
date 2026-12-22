/**
 * Anota lo que hace un proceso fuera de su memoria: qué lee y qué escribe en el disco, qué programas lanza
 * y qué código nativo carga. Lo cuenta el propio Node (`--permission-audit`) desde sus funciones internas,
 * así que da igual con qué biblioteca se lea.
 *
 * Funciona como módulo que Node carga antes que el programa (`--import`), y avisa a los procesos de Node que
 * lance el suyo para que hagan lo mismo. Del formato y de lo que se deduce se ocupa `lecturas.ts`.
 */
import { subscribe } from 'node:diagnostics_channel';
import { appendFileSync } from 'node:fs';
import { constants } from 'node:os';
import { resolve } from 'node:path';
import type { Clase } from './lecturas.ts';

/** Dónde anota un proceso lo que hace, él y los que lance. */
export const VARIABLE = 'ESTRATOS_TESTIGO';
/** Lo mismo, pero sin contar los que lance: Vitest reparte las pruebas en procesos con su propio diario. */
export const VARIABLE_SIN_HIJOS = 'ESTRATOS_TESTIGO_SIN_HIJOS';

/**
 * Lo instalado: si cambia, cambia el archivo de versiones, que ya cuenta en todas las comprobaciones. También en
 * mayúsculas, que es como averigua TypeScript si el disco las distingue.
 */
const INSTALADO = /\/node_modules(?:\/|$)/iu;

const CANALES: readonly (readonly [string, Clase])[] = [
  ['node:permission-model:child', 'programa'],
  ['node:permission-model:worker', 'hilo'],
];

const recursoDe = (aviso: unknown): string =>
  typeof aviso === 'object' && aviso !== null && 'resource' in aviso ? String(aviso.resource) : '';

const esEscritura = (aviso: unknown): boolean =>
  typeof aviso === 'object' &&
  aviso !== null &&
  'permission' in aviso &&
  aviso.permission === 'FileSystemWrite';

/** Node avisa de lo que hace, y solo avisa. Lo que no se le permite de antemano, además lo apaga. */
export const AUDITORIA: readonly string[] = [
  '--permission-audit',
  '--allow-addons',
  '--allow-inspector',
  '--disable-warning=SecurityWarning',
];

/** Las opciones con las que hay que lanzar un proceso de Node para que se vigile a sí mismo. */
export const OPCIONES_DE_NODE = [...AUDITORIA, `--import=${import.meta.url}`];

export function vigilar(diario: string): (clase: Clase, recurso: string) => void {
  const vistos = new Set<string>();
  const anotar = (clase: Clase, recurso: string): void => {
    const linea = JSON.stringify([clase, recurso]);
    // Un programa se anota cada vez: luego se cuentan para saber si todos avisaron de que empezaban.
    if (clase !== 'programa' && vistos.has(linea)) return;
    vistos.add(linea);
    appendFileSync(diario, `${linea}\n`);
  };

  subscribe('node:permission-model:fs', (aviso) => {
    const recurso = recursoDe(aviso);
    if (recurso === '') return;
    const ruta = resolve(recurso);
    if (ruta !== diario && !INSTALADO.test(ruta)) anotar(esEscritura(aviso) ? 'escribe' : 'lee', ruta);
  });
  for (const [canal, clase] of CANALES) {
    subscribe(canal, (aviso) => {
      anotar(clase, recursoDe(aviso));
    });
  }

  const cargar = process.dlopen.bind(process);
  process.dlopen = (modulo: object, archivo: string, opciones: number = constants.dlopen.RTLD_LAZY) => {
    anotar('nativo', archivo);
    cargar(modulo, archivo, opciones);
  };

  return anotar;
}

/** Los procesos de Node que lance este anotarán en el mismo diario. */
export function avisarALosHijos(diario: string): void {
  process.env[VARIABLE] = diario;
  const puestas = (process.env['NODE_OPTIONS'] ?? '').split(' ').filter((opcion) => opcion !== '');
  process.env['NODE_OPTIONS'] = [...new Set([...puestas, ...OPCIONES_DE_NODE])].join(' ');
}

/** Apunta que empieza y qué programa es. Node avisa de todo lo que lee menos del archivo con el que arranca. */
function empezar(diario: string): void {
  const anotar = vigilar(diario);
  const programa = process.argv[1];
  anotar('empieza', programa ?? '');
  if (programa !== undefined && !INSTALADO.test(programa)) anotar('lee', resolve(programa));
}

const conHijos = process.env[VARIABLE];
const sinHijos = process.env[VARIABLE_SIN_HIJOS];
if (conHijos !== undefined) {
  avisarALosHijos(conHijos);
  empezar(conHijos);
} else if (sinHijos !== undefined) {
  Reflect.deleteProperty(process.env, VARIABLE_SIN_HIJOS);
  empezar(sinHijos);
}
