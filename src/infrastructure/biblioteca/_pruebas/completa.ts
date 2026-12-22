/** Un repositorio de mentira con su biblioteca en disco: los maestros, los documentos y la instantánea. */
import { join } from 'node:path';
import { DATOS } from '#dominio/hipergrafo/_pruebas/datos.ts';
import type { ObraOriginal } from '#dominio/catalogo/original.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { escribirInstantanea, proyectar, sha256 } from '../instantanea.ts';
import { leerMaestros } from '../maestros.ts';
import { maestrosDe } from './maestros.ts';
import { repositorioDePrueba } from './repositorio.ts';
import type { RepositorioDePrueba } from './repositorio.ts';

export interface BibliotecaDePrueba extends RepositorioDePrueba {
  readonly repositorio: string;
  readonly raiz: string;
}

/** Lo que hay dentro de un documento: su identificador, repetido hasta ocupar lo que dice el catálogo. */
export function contenidoDe({ source_id: id, size_bytes: bytes }: ObraOriginal): string {
  // Una copia tiene el `source_id` de su original, y por eso el mismo contenido.
  return `${id}\n`.repeat(bytes ?? 0).slice(0, bytes ?? 0);
}

export async function bibliotecaDePrueba(datos: DatosOriginales = DATOS): Promise<BibliotecaDePrueba> {
  const repositorio = await repositorioDePrueba(null);
  const obras = datos.obras.map((obra) =>
    obra.local_path === null ? obra : { ...obra, sha256: sha256(contenidoDe(obra)) },
  );
  const { catalogo, grafo } = maestrosDe({ ...datos, obras });
  await repositorio.escribir('biblioteca/CATALOGO_MAESTRO.json', catalogo);
  await repositorio.escribir('biblioteca/GRAFO_RELACIONAL_Y_CRONOLOGIA.json', grafo);
  for (const obra of obras) {
    if (obra.local_path !== null)
      await repositorio.escribir(`biblioteca/${obra.local_path}`, contenidoDe(obra));
  }
  const raiz = join(repositorio.ruta, 'biblioteca');
  const maestros = await leerMaestros(raiz);
  if (!maestros.ok) throw new Error(maestros.problemas.join('\n'));
  await repositorio.escribirInstantanea(
    escribirInstantanea(proyectar(maestros.valor.catalogo, maestros.valor.grafo), maestros.valor.huellas),
  );
  return { ...repositorio, repositorio: repositorio.ruta, raiz };
}
