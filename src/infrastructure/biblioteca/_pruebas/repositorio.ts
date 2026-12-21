/** Un repositorio de mentira en una carpeta temporal: la instantánea y las tablas de `datos/`. */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { escribirInstantanea, huella } from '../instantanea.ts';
import type { Archivos, HuellasDeLosMaestros } from '../instantanea.ts';

export const MAESTROS: HuellasDeLosMaestros = {
  'CATALOGO_MAESTRO.json': huella(new TextEncoder().encode('catálogo')),
  'GRAFO_RELACIONAL_Y_CRONOLOGIA.json': huella(new TextEncoder().encode('grafo')),
};

/** Las tablas de `CORRECCIONES` (`hipergrafo/_pruebas/correcciones.ts`) tal como se escriben en disco. */
export const TABLAS: Readonly<Record<string, string>> = {
  'datos/correcciones/accesos.json': JSON.stringify({
    'norma-c': { acceso: 'borrador-de-norma', motivo: 'Es el borrador N1570.' },
  }),
  'datos/correcciones/prerrequisitos.json': JSON.stringify({
    c_basico: { saber: 'C básico' },
    'libro-abierto-c': { obra: 'norma-c' },
  }),
  'datos/correcciones/grafo.json': '[]',
  'datos/correcciones/catalogo.json': '[]',
};

export interface RepositorioDePrueba {
  readonly ruta: string;
  readonly escribir: (archivo: string, contenido: string) => Promise<void>;
  readonly escribirInstantanea: (archivos: Archivos) => Promise<void>;
  readonly borrar: () => Promise<void>;
}

export async function repositorioDePrueba(datos: DatosOriginales | null): Promise<RepositorioDePrueba> {
  const ruta = await mkdtemp(join(tmpdir(), 'estratos-repositorio-'));
  const repositorio: RepositorioDePrueba = {
    ruta,
    async escribir(archivo, contenido) {
      await mkdir(dirname(join(ruta, archivo)), { recursive: true });
      await writeFile(join(ruta, archivo), contenido);
    },
    async escribirInstantanea(archivos) {
      await rm(join(ruta, 'datos/instantanea'), { recursive: true, force: true });
      for (const [nombre, contenido] of archivos)
        await repositorio.escribir(`datos/instantanea/${nombre}`, contenido);
    },
    async borrar() {
      await rm(ruta, { recursive: true, force: true });
    },
  };
  for (const [archivo, contenido] of Object.entries(TABLAS)) await repositorio.escribir(archivo, contenido);
  if (datos !== null) await repositorio.escribirInstantanea(escribirInstantanea(datos, MAESTROS));
  return repositorio;
}
