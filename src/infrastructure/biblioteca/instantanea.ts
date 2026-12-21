/**
 * La instantánea (`datos/instantanea/`): lo que el repositorio público guarda del catálogo y del grafo.
 *
 * Es una proyección fiel de los maestros, con dos diferencias: cada colección va en su archivo, una
 * entrada por línea y ordenada por identificador, para que un cambio se lea en un diff; y los dos
 * documentos de origen pierden sus autores y su dirección, que identifican a una persona. Fuera de las
 * seis colecciones no entra nada: ni `root_directory`, que es una ruta personal, ni las cabeceras (título,
 * fecha, versión), ni los resúmenes, índices y cifras, que se recalculan desde las colecciones salvo una
 * (cuántos PDF hay dentro de los zip), ni `prompt_blocks_coverage`, los títulos de los bloques del
 * encargo (A a T) y sus carpetas, que el libro no usa y que solo estaban ahí.
 *
 * `sello.json` guarda la huella de los maestros de los que sale y la de cada archivo. Así, sin la
 * biblioteca, se sabe si alguien ha tocado un archivo sin rehacer el sello; y con ella, si la instantánea
 * entera, sello incluido, está al día. El sello no es una firma: quien lo recalcule a mano lo engaña.
 */
import { createHash } from 'node:crypto';
import type { z } from 'zod';
import type { ObraOriginal } from '#dominio/catalogo/original.ts';
import type {
  AristaOriginal,
  CarpetaOriginal,
  DatosOriginales,
  HiperaristaOriginal,
  HitoOriginal,
  RutaOriginal,
} from '#dominio/hipergrafo/original.ts';
import {
  esquemaDeArista,
  esquemaDeCarpeta,
  esquemaDeHiperarista,
  esquemaDeHito,
  esquemaDelSello,
  esquemaDeObra,
  esquemaDeRuta,
} from './esquemas.ts';
import type { Sello } from './esquemas.ts';
import { validar } from './problemas.ts';
import type { Validacion } from './problemas.ts';

export const CARPETA_DE_LA_INSTANTANEA = 'datos/instantanea';
export const SELLO = 'sello.json';
export const MAESTRO_DEL_CATALOGO = 'CATALOGO_MAESTRO.json';
export const MAESTRO_DEL_GRAFO = 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json';

/** Nombre de archivo → contenido. */
export type Archivos = ReadonlyMap<string, string>;

/** Los archivos de la instantánea, además del sello. Ni uno más ni uno menos. */
const COLECCIONES = [
  'aristas.jsonl',
  'carpetas.jsonl',
  'hiperaristas.jsonl',
  'hitos.jsonl',
  'obras.jsonl',
  'rutas.jsonl',
] as const;

export type Huella = Sello['maestros'][typeof MAESTRO_DEL_CATALOGO];
export type HuellasDeLosMaestros = Sello['maestros'];

export function sha256(contenido: string | Uint8Array): string {
  return createHash('sha256').update(contenido).digest('hex');
}

export function huella(contenido: Uint8Array): Huella {
  return { sha256: sha256(contenido), bytes: contenido.byteLength };
}

const porId = <T extends { readonly id: string }>(elementos: readonly T[]): readonly T[] =>
  [...elementos].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/** Los documentos de origen se publican sin autores ni dirección: son una persona y una ruta de su equipo. */
function anonimizar(obra: ObraOriginal): ObraOriginal {
  return obra.access_group === 'user_original_source' ? { ...obra, authors: [], canonical_url: '' } : obra;
}

/** Lo que la proyección lee de cada maestro. */
export interface CatalogoProyectable {
  readonly items: readonly ObraOriginal[];
}

export interface GrafoProyectable {
  readonly milestones: readonly HitoOriginal[];
  readonly edges: readonly AristaOriginal[];
  readonly hyperedges: readonly HiperaristaOriginal[];
  readonly reading_tracks: readonly RutaOriginal[];
  readonly folders: readonly CarpetaOriginal[];
}

export function proyectar(catalogo: CatalogoProyectable, grafo: GrafoProyectable): DatosOriginales {
  return {
    obras: porId(catalogo.items.map(anonimizar)),
    hitos: porId(grafo.milestones),
    aristas: porId(grafo.edges),
    hiperaristas: porId(grafo.hyperedges),
    rutas: porId(grafo.reading_tracks),
    carpetas: porId(grafo.folders),
  };
}

const lineas = (elementos: readonly unknown[]): string =>
  elementos.map((elemento) => `${JSON.stringify(elemento)}\n`).join('');

const contar = (contenido: string): number => contenido.split('\n').length - 1;

export function escribirInstantanea(datos: DatosOriginales, maestros: HuellasDeLosMaestros): Archivos {
  const colecciones = new Map<string, string>([
    ['aristas.jsonl', lineas(datos.aristas)],
    ['carpetas.jsonl', lineas(datos.carpetas)],
    ['hiperaristas.jsonl', lineas(datos.hiperaristas)],
    ['hitos.jsonl', lineas(datos.hitos)],
    ['obras.jsonl', lineas(datos.obras)],
    ['rutas.jsonl', lineas(datos.rutas)],
  ]);
  const sello: Sello = {
    formato: 1,
    maestros,
    archivos: Object.fromEntries(
      [...colecciones].map(([nombre, contenido]) => [
        nombre,
        { sha256: sha256(contenido), lineas: contar(contenido) },
      ]),
    ),
  };
  return new Map([...colecciones, [SELLO, `${JSON.stringify(sello, null, 2)}\n`]]);
}

function leerColeccion<T extends { readonly id: string }>(
  archivos: Archivos,
  nombre: string,
  esquema: z.ZodType<T>,
  problemas: string[],
): readonly T[] {
  const contenido = archivos.get(nombre) ?? '';
  const elementos: T[] = [];
  const lineas = contenido.split('\n');
  /** Lo que queda detrás del último salto no es una línea entera: no se tira sin avisar. */
  const resto = lineas.pop() ?? '';
  if (resto !== '') {
    problemas.push(
      `${CARPETA_DE_LA_INSTANTANEA}/${nombre}, línea ${lineas.length + 1}: no acaba en salto de línea.`,
    );
  }
  lineas.forEach((linea, i) => {
    const donde = `${CARPETA_DE_LA_INSTANTANEA}/${nombre}, línea ${i + 1}`;
    let dato: unknown;
    try {
      dato = JSON.parse(linea);
    } catch {
      problemas.push(`${donde}: no es JSON.`);
      return;
    }
    const resultado = validar(esquema, dato, donde);
    if (!resultado.ok) {
      problemas.push(...resultado.problemas);
      return;
    }
    const anterior = elementos.at(-1);
    if (anterior !== undefined && anterior.id >= resultado.valor.id) {
      problemas.push(
        `${donde}: «${resultado.valor.id}» va detrás de «${anterior.id}»; las líneas se ordenan por identificador, sin repetir.`,
      );
    }
    elementos.push(resultado.valor);
  });
  return elementos;
}

export interface InstantaneaLeida {
  readonly datos: DatosOriginales;
  readonly sello: Sello;
}

/** Comprueba el sello y la forma de cada línea. */
export function leerInstantanea(archivos: Archivos): Validacion<InstantaneaLeida> {
  const donde = `${CARPETA_DE_LA_INSTANTANEA}/${SELLO}`;
  const textoDelSello = archivos.get(SELLO);
  if (textoDelSello === undefined) return { ok: false, problemas: [`Falta ${donde}.`] };
  let datosDelSello: unknown;
  try {
    datosDelSello = JSON.parse(textoDelSello);
  } catch {
    return { ok: false, problemas: [`${donde}: no es JSON.`] };
  }
  const sello = validar(esquemaDelSello, datosDelSello, donde);
  if (!sello.ok) return sello;

  const problemas: string[] = [];
  const nombres = new Set([...COLECCIONES, ...Object.keys(sello.valor.archivos), ...archivos.keys()]);
  nombres.delete(SELLO);
  for (const nombre of [...nombres].sort()) {
    const contenido = archivos.get(nombre);
    const sellado = sello.valor.archivos[nombre];
    const archivo = `${CARPETA_DE_LA_INSTANTANEA}/${nombre}`;
    if (sellado !== undefined && !COLECCIONES.some((coleccion) => coleccion === nombre)) {
      problemas.push(`${archivo} figura en el sello y no es ninguna de las seis colecciones.`);
    } else if (contenido === undefined) {
      problemas.push(
        sellado === undefined ? `Falta ${archivo}.` : `Falta ${archivo}, que figura en el sello.`,
      );
    } else if (sellado === undefined) problemas.push(`${archivo} no figura en el sello.`);
    else if (sha256(contenido) !== sellado.sha256 || contar(contenido) !== sellado.lineas) {
      problemas.push(
        `${archivo} no coincide con su sello: se ha cambiado a mano. Se regenera con «pnpm instantanea», que lee los maestros.`,
      );
    }
  }
  if (problemas.length > 0) return { ok: false, problemas };

  const datos: DatosOriginales = {
    obras: leerColeccion(archivos, 'obras.jsonl', esquemaDeObra, problemas),
    hitos: leerColeccion(archivos, 'hitos.jsonl', esquemaDeHito, problemas),
    aristas: leerColeccion(archivos, 'aristas.jsonl', esquemaDeArista, problemas),
    hiperaristas: leerColeccion(archivos, 'hiperaristas.jsonl', esquemaDeHiperarista, problemas),
    rutas: leerColeccion(archivos, 'rutas.jsonl', esquemaDeRuta, problemas),
    carpetas: leerColeccion(archivos, 'carpetas.jsonl', esquemaDeCarpeta, problemas),
  };
  return problemas.length > 0 ? { ok: false, problemas } : { ok: true, valor: { datos, sello: sello.valor } };
}

/** Qué archivos de la instantánea versionada no son los que salen de los maestros. */
export function diferencias(esperada: Archivos, versionada: Archivos): readonly string[] {
  const nombres = [...new Set([...esperada.keys(), ...versionada.keys()])].sort();
  return nombres.flatMap((nombre) => {
    const debe = esperada.get(nombre);
    const hay = versionada.get(nombre);
    const archivo = `${CARPETA_DE_LA_INSTANTANEA}/${nombre}`;
    if (debe === hay) return [];
    if (hay === undefined) return [`Falta ${archivo}.`];
    if (debe === undefined) return [`Sobra ${archivo}.`];
    const [a, b] = [debe.split('\n'), hay.split('\n')];
    const linea = a.findIndex((texto, i) => texto !== b[i]);
    return [
      `${archivo} no coincide con los maestros desde la línea ${(linea === -1 ? a.length : linea) + 1}.`,
    ];
  });
}
