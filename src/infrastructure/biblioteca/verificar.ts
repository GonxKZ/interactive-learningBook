/**
 * Los documentos en disco, comprobados uno a uno con el catálogo: que están, que ocupan lo que dice y que
 * su SHA-256 es el suyo. Solo se lee.
 *
 * Leer dos gigas y medio en cada construcción sería un estorbo. La huella de cada archivo se guarda en
 * `.cache/` con su tamaño y su fecha, y no se vuelve a calcular mientras no cambien.
 */
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, realpath, rename, writeFile } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import { esRutaSegura } from '#dominio/catalogo/coherencia.ts';
import { esFaltante, leerTexto } from './disco.ts';

export interface ArchivoEsperado {
  /** Relativa a la raíz de la biblioteca. */
  readonly ruta: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface OrdenDeVerificar {
  readonly raiz: string;
  readonly archivos: readonly ArchivoEsperado[];
  /** Archivo donde se guardan las huellas ya calculadas. */
  readonly cache: string;
}

export interface Verificacion {
  readonly archivos: number;
  /** Los que ha habido que leer enteros porque su huella no estaba guardada. */
  readonly leidos: number;
  /** En el orden del catálogo. */
  readonly problemas: readonly string[];
}

const A_LA_VEZ = 8;
const TROZO = 1 << 20;

const esquemaDeHuella = z.strictObject({ bytes: z.number(), fecha: z.string(), sha256: z.string() });
const esquemaDeLaCache = z.strictObject({
  formato: z.literal(1),
  raiz: z.string(),
  huellas: z.record(z.string(), esquemaDeHuella),
});
type HuellaGuardada = z.infer<typeof esquemaDeHuella>;

/** Una caché que no se entiende es una caché vacía. */
async function leerCache(archivo: string, raiz: string): Promise<ReadonlyMap<string, HuellaGuardada>> {
  try {
    const cache = esquemaDeLaCache.parse(JSON.parse((await leerTexto(archivo)) ?? 'null'));
    return new Map(cache.raiz === raiz ? Object.entries(cache.huellas) : []);
  } catch {
    return new Map();
  }
}

/** Se escribe aparte y se cambia de nombre: dos construcciones a la vez no la dejan a medias. */
async function guardarCache(
  archivo: string,
  raiz: string,
  huellas: ReadonlyMap<string, HuellaGuardada>,
): Promise<void> {
  const provisional = `${archivo}.${process.pid}`;
  try {
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(provisional, JSON.stringify({ formato: 1, raiz, huellas: Object.fromEntries(huellas) }));
    await rename(provisional, archivo);
  } catch {
    // Sin caché, la próxima vez se vuelve a leer todo. No es un defecto de la biblioteca.
  }
}

async function calcular(archivo: string): Promise<string> {
  const resumen = createHash('sha256');
  await pipeline(createReadStream(archivo, { highWaterMark: TROZO }), resumen);
  return resumen.digest('hex');
}

export async function verificarArchivos({ raiz, archivos, cache }: OrdenDeVerificar): Promise<Verificacion> {
  const guardadas = await leerCache(cache, raiz);
  const huellas = new Map<string, HuellaGuardada>();
  const real = await realpath(raiz).catch(() => raiz);
  let leidos = 0;

  async function defecto({ ruta, bytes, sha256 }: ArchivoEsperado): Promise<string | null> {
    if (!esRutaSegura(ruta)) return `«${ruta}» no es una ruta de dentro de la biblioteca.`;
    const archivo = join(real, ruta);
    let estado;
    try {
      estado = await lstat(archivo, { bigint: true });
      if (!estado.isFile()) return `«${ruta}» no es un archivo corriente.`;
      if ((await realpath(archivo)) !== real + sep + ruta.split('/').join(sep))
        return `«${ruta}» pasa por un enlace simbólico.`;
    } catch (error) {
      if (esFaltante(error)) return `Falta «${ruta}» en la biblioteca.`;
      throw error;
    }
    const tamano = Number(estado.size);
    if (tamano !== bytes) return `«${ruta}» ocupa ${tamano} bytes y el catálogo dice ${bytes}.`;
    const fecha = String(estado.mtimeNs);
    const guardada = guardadas.get(ruta);
    let huella = guardada?.sha256;
    if (huella === undefined || guardada?.bytes !== tamano || guardada.fecha !== fecha) {
      leidos += 1;
      huella = await calcular(archivo);
    }
    huellas.set(ruta, { bytes: tamano, fecha, sha256: huella });
    return huella === sha256
      ? null
      : `«${ruta}» no es el archivo del catálogo: su SHA-256 es ${huella} y debería ser ${sha256}.`;
  }

  const defectos: (string | null)[] = archivos.map(() => null);
  const pendientes = archivos.entries();
  await Promise.all(
    Array.from({ length: A_LA_VEZ }, async () => {
      for (const [posicion, archivo] of pendientes) defectos[posicion] = await defecto(archivo);
    }),
  );
  if (leidos > 0 || huellas.size !== guardadas.size) await guardarCache(cache, raiz, huellas);
  return { archivos: archivos.length, leidos, problemas: defectos.filter((uno) => uno !== null) };
}
