/**
 * Las disecciones del libro, encontradas por la convención de carpetas: `contenido/disecciones/<id>.ts`.
 *
 * Se leen al construir. Al navegador llega el programa ya impreso.
 */
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import { trocear } from '#dominio/anatomia/trocear.ts';
import type { Trozo } from '#dominio/anatomia/trocear.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Lenguaje } from '../evidencia/codigo/colorear.ts';

const datos = import.meta.glob<Diseccion>('/contenido/disecciones/*.ts', { eager: true, import: 'default' });
const planes = import.meta.glob<Readonly<Record<string, unknown>>>('/contenido/plan/volumen-*.ts', {
  eager: true,
});

/** Las que promete un volumen del plan. No están en la ficha del capítulo: van aparte, en su lista. */
export function previstasEn(plan: Readonly<Record<string, unknown>>): readonly string[] {
  return Object.entries(plan)
    .filter(([nombre]) => nombre.startsWith('diseccionesDelVolumen'))
    .flatMap(([, lista]): unknown[] =>
      typeof lista === 'object' && lista !== null ? Object.values(lista) : [],
    )
    .flat()
    .filter((id) => typeof id === 'string');
}

export const diseccionesPrevistas: readonly string[] = Object.values(planes).flatMap(previstasEn);

const nombreDe = (ruta: string): string => (ruta.split('/').at(-1) ?? ruta).replace(/\.ts$/u, '');

function reunir(): ReadonlyMap<string, Diseccion> {
  const porId = new Map<string, Diseccion>();
  for (const [ruta, diseccion] of Object.entries(datos)) {
    if (nombreDe(ruta) !== diseccion.id) {
      throw new Error(`${ruta} dice ser «${diseccion.id}»: el archivo y el id tienen que llamarse igual`);
    }
    porId.set(diseccion.id, diseccion);
  }
  return porId;
}

export const disecciones = reunir();

/** El programa partido en piezas. Si algo no encaja, detiene la construcción con la lista entera. */
export function trozosDe(diseccion: Diseccion): readonly Trozo[] {
  const { trozos, defectos } = trocear(diseccion);
  const todos = [...defectosDeAnatomia(diseccion), ...defectos];
  if (todos.length > 0) {
    throw new Error(
      `La disección «${diseccion.id}» tiene ${todos.length} problemas:\n- ${todos.join('\n- ')}`,
    );
  }
  return trozos;
}

/** Con qué se colorea lo que dice `gramatica`. */
const LENGUAJES: Readonly<Record<string, Lenguaje>> = {
  c: 'c',
  cpp: 'cpp',
  cuda: 'cuda',
  rust: 'rust',
  java: 'java',
  python: 'python',
  typescript: 'typescript',
  javascript: 'javascript',
  asm: 'asm',
  riscv: 'riscv',
  llvm: 'llvm',
  bash: 'shellscript',
  txt: 'texto',
  text: 'texto',
};

export function lenguajeDe({ id, gramatica }: Pick<Diseccion, 'id' | 'gramatica'>): Lenguaje {
  const lenguaje = LENGUAJES[gramatica];
  if (lenguaje === undefined) {
    const hay = Object.keys(LENGUAJES).join(', ');
    throw new Error(`«${id}»: no sé colorear «${gramatica}». Las gramáticas que hay: ${hay}`);
  }
  return lenguaje;
}

/** «línea 3», «líneas 1 a 6»; de una pieza que sale varias veces, todas: «líneas 4, 5 y 6». */
export function lugarDe({ tramos }: Pick<Diseccion, 'tramos'>, pieza: IdPieza): string {
  const suyos = tramos[pieza] ?? [];
  const [primero] = suyos;
  if (primero !== undefined && suyos.length === 1 && primero.lineaFinal > primero.linea) {
    return `líneas ${primero.linea} a ${primero.lineaFinal}`;
  }
  const lineas = [...new Set(suyos.map(({ linea }) => linea))].map(String);
  const ultima = lineas.at(-1) ?? '';
  return lineas.length < 2 ? `línea ${ultima}` : `líneas ${lineas.slice(0, -1).join(', ')} y ${ultima}`;
}
