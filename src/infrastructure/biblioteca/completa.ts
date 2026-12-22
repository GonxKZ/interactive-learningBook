/**
 * Lo que se comprueba antes de construir (ADR 0003, punto 3). Si la biblioteca está en disco, que la
 * instantánea versionada sale de sus maestros y que cada documento es el del catálogo. Si no está, nada:
 * la instantánea trae su sello y se comprueba al abrirla.
 */
import { join } from 'node:path';
import { ErrorDeBiblioteca } from './biblioteca.ts';
import { leerCarpeta } from './disco.ts';
import { CARPETA_DE_LA_INSTANTANEA, diferencias, escribirInstantanea, proyectar } from './instantanea.ts';
import { localizarBiblioteca } from './localizar.ts';
import { leerMaestros } from './maestros.ts';
import { verificarArchivos } from './verificar.ts';

const CACHE_DE_HUELLAS = '.cache/biblioteca/huellas.json';

export type Comprobacion =
  | { readonly modo: 'instantanea' }
  | {
      readonly modo: 'completa';
      readonly raiz: string;
      readonly archivos: number;
      /** Los que ha habido que leer enteros; los demás no han cambiado desde la última vez. */
      readonly leidos: number;
    };

export interface OrdenDeComprobar {
  /** Raíz del repositorio. */
  readonly repositorio: string;
  readonly entorno: Readonly<Record<string, string | undefined>>;
}

export async function comprobarBiblioteca({ repositorio, entorno }: OrdenDeComprobar): Promise<Comprobacion> {
  const raiz = localizarBiblioteca(entorno, repositorio);
  if (raiz === null) return { modo: 'instantanea' };

  const maestros = await leerMaestros(raiz);
  if (!maestros.ok) throw new ErrorDeBiblioteca(maestros.problemas);
  const datos = proyectar(maestros.valor.catalogo, maestros.valor.grafo);
  const cambios = diferencias(
    escribirInstantanea(datos, maestros.valor.huellas),
    await leerCarpeta(join(repositorio, CARPETA_DE_LA_INSTANTANEA)),
  );
  if (cambios.length > 0) {
    throw new ErrorDeBiblioteca([
      ...cambios,
      'La instantánea no está al día: se regenera con «pnpm instantanea».',
    ]);
  }

  const { archivos, leidos, problemas } = await verificarArchivos({
    raiz,
    archivos: datos.obras.flatMap(({ local_path: ruta, sha256, size_bytes: bytes }) =>
      ruta === null || sha256 === null || bytes === null ? [] : [{ ruta, sha256, bytes }],
    ),
    cache: join(repositorio, CACHE_DE_HUELLAS),
  });
  if (problemas.length > 0) throw new ErrorDeBiblioteca(problemas);
  return { modo: 'completa', raiz, archivos, leidos };
}
