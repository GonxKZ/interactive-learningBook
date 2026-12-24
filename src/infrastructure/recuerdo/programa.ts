/**
 * De qué archivos está hecho un programa, y una huella de todos.
 *
 * Con ella se sabe si algo calculado otro día saldría igual hoy: cambia si cambia el programa, cualquier archivo que
 * importe, la versión instalada de una biblioteca o la de Node.
 */
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const AQUI = fileURLToPath(import.meta.url);
const SU_SITIO = join('src', 'infrastructure', 'recuerdo', 'programa.ts');

/** Al construir el sitio, Vite junta este archivo con otros y lo saca de su carpeta: entonces es el proyecto que se construye. */
export const RAIZ_DEL_PROGRAMA = AQUI.endsWith(SU_SITIO) ? AQUI.slice(0, -SU_SITIO.length) : process.cwd();

const IMPORTA = /\b(?:from|import)\s*\(?\s*(['"])([^'"\n?]+)(?:\?[^'"\n]*)?\1/gu;

const PAQUETE = z.object({ imports: z.record(z.string(), z.string()).default({}) });

/** Un alias del proyecto en la ruta que tiene; `null` si es una biblioteca, que va en el archivo de versiones. */
function sitioDe(
  pedido: string,
  desde: string,
  alias: readonly (readonly [string, string])[],
): string | null {
  if (pedido.startsWith('.')) return normalize(join(dirname(desde), pedido));
  for (const [nombre, destino] of alias) {
    if (nombre === pedido) return normalize(destino);
    const principio = nombre.endsWith('*') ? nombre.slice(0, -1) : null;
    if (principio !== null && pedido.startsWith(principio)) {
      return normalize(destino.replace('*', pedido.slice(principio.length)));
    }
  }
  return null;
}

/** Los archivos del proyecto que usa un programa, con su texto: él y todo lo que importa, siguiendo cada importación. */
export async function archivosDelPrograma(
  raiz: string,
  entradas: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const { imports } = PAQUETE.parse(JSON.parse(await readFile(join(raiz, 'package.json'), 'utf8')));
  const alias = Object.entries(imports);
  const textos = new Map<string, string>();
  const vistos = new Set<string>();
  const seguir = async (archivo: string, pedidoPor: string | null): Promise<void> => {
    if (vistos.has(archivo)) return;
    vistos.add(archivo);
    let texto: string;
    try {
      texto = await readFile(join(raiz, archivo), 'utf8');
    } catch (error) {
      // Lo que parece una importación dentro de un comentario no es de nadie. Una entrada que falta sí es un error.
      if (pedidoPor === null) throw error;
      return;
    }
    textos.set(archivo, texto);
    const pedidos = [...texto.matchAll(IMPORTA)].flatMap(
      ([, , pedido = '']) => sitioDe(pedido, archivo, alias) ?? [],
    );
    await Promise.all(pedidos.map((sitio) => seguir(sitio, archivo)));
  };
  await Promise.all(entradas.map((entrada) => seguir(normalize(entrada), null)));
  return textos;
}

/** Lo que pnpm ha instalado de verdad. `pnpm-lock.yaml` dice lo que habría que instalar, y puede ir por delante. */
const INSTALADO = join('node_modules', '.pnpm', 'lock.yaml');

/** El reloj de los archivos va a saltos de unos milisegundos, en este tiempo no se sabe qué fue antes. */
const SALTO_DEL_RELOJ = 50;

export interface Programa {
  /** Cambia si cambia cualquiera de sus archivos, una biblioteca instalada o Node. */
  readonly huella: string;
  /**
   * Si en el disco sigue el programa que está en marcha. Se carga al arrancar y su huella se saca después: si alguien lo
   * toca entretanto, lo que calcula es del de antes y la huella, del nuevo.
   */
  readonly sigueIgual: () => Promise<boolean>;
}

export async function leerPrograma(
  raiz: string,
  entradas: readonly string[],
  arranque = performance.timeOrigin,
): Promise<Programa> {
  const [archivos, versiones] = await Promise.all([
    archivosDelPrograma(raiz, entradas),
    readFile(join(raiz, INSTALADO), 'utf8'),
  ]);
  const enOrden = [...archivos].sort(([uno], [otro]) => (uno < otro ? -1 : 1));
  const suyos = [...archivos.keys(), INSTALADO].map((archivo) => join(raiz, archivo));
  return {
    huella: createHash('sha256')
      .update(JSON.stringify([process.version, versiones, enOrden]))
      .digest('hex'),
    sigueIgual: async () => {
      try {
        // La fecha en que cambió el archivo, y no la de su texto, que se conserva al ponerlo en el sitio de otro.
        const fechas = await Promise.all(suyos.map(async (archivo) => (await stat(archivo)).ctimeMs));
        return fechas.every((fecha) => fecha < arranque - SALTO_DEL_RELOJ);
      } catch {
        return false;
      }
    },
  };
}
