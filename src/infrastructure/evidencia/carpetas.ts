/**
 * Lectura de las carpetas de ejemplos: qué hay, de qué está hecho y si lo guardado sigue valiendo.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { hostname, userInfo } from 'node:os';
import { join } from 'node:path';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { ARCHIVOS_DE_EVIDENCIA, defectosDeEjemplo } from '#dominio/evidencia/defectos.ts';
import type { CarpetaDeEjemplo, Guardado } from '#dominio/evidencia/defectos.ts';
import { enAhorro } from '#dominio/evidencia/evidencia.ts';
import type { HuellaDeArchivo, HuellasDeFuentes, ManifiestoDeEjemplo } from '#dominio/evidencia/evidencia.ts';
import { jsonCanonico, materialDeHuella, queSeEjecuta } from '#dominio/evidencia/huella.ts';
import { leerManifiesto, leerResultado } from './esquemas.ts';

export const sha256 = (datos: string | Uint8Array): string =>
  createHash('sha256').update(datos).digest('hex');

export interface Huella {
  readonly valor: string;
  readonly fuentes: HuellasDeFuentes;
}

/** La huella de lo que decide un resultado: una parte del manifiesto y los archivos, en orden. */
export function huellaDe(loQueDecide: unknown, archivos: readonly HuellaDeArchivo[]): Huella {
  const fuentes: HuellasDeFuentes = { manifiesto: sha256(jsonCanonico(loQueDecide)), archivos };
  return { valor: sha256(materialDeHuella(fuentes)), fuentes };
}

export const esFalta = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR');

/** Un JSON del disco, sin interpretar: puede faltar o no ser JSON. */
export async function leerJson(ruta: string): Promise<Guardado<unknown>> {
  let texto: string;
  try {
    texto = await readFile(ruta, 'utf8');
  } catch (error) {
    if (esFalta(error)) return { estado: 'falta' };
    throw error;
  }
  try {
    const valor: unknown = JSON.parse(texto);
    return { estado: 'leido', valor };
  } catch (error) {
    return { estado: 'ilegible', motivo: error instanceof Error ? error.message : 'no es JSON' };
  }
}

/** Todos los archivos de una carpeta y de sus subcarpetas, con la ruta desde ella y separada por «/». */
export async function archivosDe(carpeta: string): Promise<readonly string[]> {
  const entradas = await readdir(carpeta, { recursive: true, withFileTypes: true });
  return entradas
    .filter((entrada) => !entrada.isDirectory())
    .map((entrada) =>
      join(entrada.parentPath, entrada.name)
        .slice(carpeta.length + 1)
        .split('\\')
        .join('/'),
    )
    .sort();
}

/**
 * El nombre de la persona y el de la máquina, que no pueden acabar en lo que se publica. Los nombres
 * genéricos de las máquinas de integración, como «runner», no delatan a nadie y darían falsas alarmas.
 */
export function identidadDeEstaMaquina(): { readonly usuario: string; readonly nombre: string } {
  const genericos = new Set([
    'root',
    'runner',
    'ubuntu',
    'user',
    'usuario',
    'admin',
    'localhost',
    'estratos',
  ]);
  const propio = (nombre: string): string => (nombre.length >= 3 && !genericos.has(nombre) ? nombre : '');
  return { usuario: propio(userInfo().username), nombre: propio(hostname()) };
}

export function nombresDeEstaMaquina(): readonly string[] {
  const { usuario, nombre } = identidadDeEstaMaquina();
  return [usuario, nombre].filter((uno) => uno !== '');
}

export const carpetaDeEjemplo = (raiz: string, id: string): string =>
  join(raiz, 'ejemplos', ...id.split('/'));

export type LecturaDeEjemplo =
  | {
      readonly bien: true;
      readonly carpeta: CarpetaDeEjemplo;
      /** El texto de cada archivo declarado que existe. */
      readonly fuentes: ReadonlyMap<string, string>;
      /** Los bytes de cada archivo declarado que existe. */
      readonly bytes: ReadonlyMap<string, Uint8Array>;
    }
  | { readonly bien: false; readonly defectos: readonly string[] };

/** Lee todo lo que hace falta para juzgar un ejemplo. No juzga: eso lo hace el dominio. */
export async function leerEjemplo(
  raiz: string,
  id: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<LecturaDeEjemplo> {
  const carpeta = carpetaDeEjemplo(raiz, id);
  const datos = await leerJson(join(carpeta, 'manifiesto.json'));
  if (datos.estado === 'falta')
    return { bien: false, defectos: [`no hay ningún ejemplo «${id}»: falta su manifiesto.json`] };
  if (datos.estado === 'ilegible')
    return { bien: false, defectos: [`manifiesto.json no es JSON válido (${datos.motivo})`] };
  const leido = leerManifiesto(datos.valor);
  if (!leido.bien)
    return { bien: false, defectos: [`manifiesto.json no encaja con lo esperado (${leido.motivo})`] };
  const manifiesto: ManifiestoDeEjemplo = leido.valor;

  const presentes = await archivosDe(carpeta);
  const hay = new Set(presentes);
  const bytes = new Map<string, Uint8Array>();
  for (const archivo of manifiesto.archivos) {
    if (hay.has(archivo) && !ARCHIVOS_DE_EVIDENCIA.includes(archivo)) {
      bytes.set(archivo, new Uint8Array(await readFile(join(carpeta, archivo))));
    }
  }
  const decodificar = new TextDecoder('utf-8');
  const fuentes = new Map([...bytes].map(([archivo, contenido]) => [archivo, decodificar.decode(contenido)]));
  const completas = manifiesto.archivos.every((archivo) => bytes.has(archivo));
  const huella = completas
    ? huellaDe(
        queSeEjecuta(manifiesto),
        manifiesto.archivos.map((nombre) => ({ nombre, huella: sha256(bytes.get(nombre) ?? '') })),
      )
    : null;

  const guardado = await leerJson(join(carpeta, 'resultados.json'));
  const resultado = ((): CarpetaDeEjemplo['resultado'] => {
    if (guardado.estado !== 'leido') return guardado;
    const valido = leerResultado(guardado.valor);
    return valido.bien
      ? { estado: 'leido', valor: valido.valor }
      : { estado: 'ilegible', motivo: valido.motivo };
  })();

  return {
    bien: true,
    carpeta: { id, manifiesto, presentes, resultado, huella, nombresDeLaMaquina },
    fuentes,
    bytes,
  };
}

export interface Hallazgos {
  readonly ejemplos: readonly IdEjemplo[];
  /** Lo que hay en ejemplos/ y no es un ejemplo: carpetas sin manifiesto, archivos sueltos. */
  readonly sueltos: readonly string[];
}

/** Recorre ejemplos/<capítulo>/<nombre>/ y separa los ejemplos de lo que sobra. */
export async function buscarEjemplos(raiz: string): Promise<Hallazgos> {
  const ejemplos: IdEjemplo[] = [];
  const sueltos: string[] = [];
  let capitulos;
  try {
    capitulos = await readdir(join(raiz, 'ejemplos'), { withFileTypes: true });
  } catch (error) {
    if (esFalta(error)) return { ejemplos, sueltos };
    throw error;
  }
  for (const capitulo of capitulos.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!capitulo.isDirectory()) {
      sueltos.push(`ejemplos/${capitulo.name}`);
      continue;
    }
    const nombres = await readdir(join(raiz, 'ejemplos', capitulo.name), { withFileTypes: true });
    for (const nombre of nombres.sort((a, b) => a.name.localeCompare(b.name))) {
      const id: IdEjemplo = `${capitulo.name}/${nombre.name}`;
      if (!nombre.isDirectory()) sueltos.push(`ejemplos/${id}`);
      else if (hayManifiesto(await archivosDe(join(raiz, 'ejemplos', id)))) ejemplos.push(id);
      else sueltos.push(`ejemplos/${id}`);
    }
  }
  return { ejemplos, sueltos };
}

const hayManifiesto = (archivos: readonly string[]): boolean => archivos.includes('manifiesto.json');

/**
 * Todo lo que está mal en la evidencia de los ejemplos del repositorio, con la carpeta delante.
 * Es lo que mira «pnpm evidencia:comprobar» y lo que comprueban las pruebas en la integración continua.
 */
export async function revisarEjemplos(
  raiz: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<readonly string[]> {
  const { ejemplos, sueltos } = await buscarEjemplos(raiz);
  const problemas = sueltos.map(
    (suelto) =>
      `${suelto}: no es la carpeta de un ejemplo, porque le falta manifiesto.json; bórralo o escribe su manifiesto`,
  );
  for (const id of ejemplos) {
    const lectura = await leerEjemplo(raiz, id, nombresDeLaMaquina);
    const defectos = lectura.bien ? defectosDeEjemplo(lectura.carpeta) : lectura.defectos;
    problemas.push(...defectos.map((defecto) => `ejemplos/${id}: ${defecto}`));
  }
  return problemas;
}

/** Los resultados que se tomaron con el procesador en ahorro de energía: valen, pero sus tiempos no. */
export async function medidasEnAhorro(raiz: string): Promise<readonly string[]> {
  const avisos: string[] = [];
  for (const id of (await buscarEjemplos(raiz)).ejemplos) {
    const lectura = await leerEjemplo(raiz, id);
    const estado =
      lectura.bien && lectura.carpeta.resultado.estado === 'leido'
        ? lectura.carpeta.resultado.valor.estado
        : undefined;
    if (estado === undefined || !enAhorro(estado)) continue;
    const frecuencia = estado.megahercios === null ? '' : `, a ${String(estado.megahercios)} MHz como mucho`;
    avisos.push(
      `ejemplos/${id}: se ejecutó en ahorro de energía («${String(estado.perfil)}»${frecuencia}). Si enseña tiempos, repítelo con el perfil normal: «pnpm ejemplos ${id} --forzar»`,
    );
  }
  return avisos;
}
