/**
 * Regenerar y comprobar `datos/instantanea/` (ADR 0003).
 *
 *   pnpm instantanea              la escribe desde los maestros de la biblioteca
 *   pnpm instantanea --comprobar  falla si la versionada no es la que sale de los maestros; sin la
 *                                 biblioteca, comprueba solo su sello
 *
 * Antes de escribir pasa cada archivo por las reglas de la guardia de publicación: si alguno no podría
 * subirse a un repositorio público, no se escribe ninguno.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { leerCarpeta } from '#infra/biblioteca/disco.ts';
import {
  CARPETA_DE_LA_INSTANTANEA,
  diferencias,
  escribirInstantanea,
  leerInstantanea,
  proyectar,
} from '#infra/biblioteca/instantanea.ts';
import type { Archivos } from '#infra/biblioteca/instantanea.ts';
import { localizarBiblioteca } from '#infra/biblioteca/localizar.ts';
import { leerMaestros } from '#infra/biblioteca/maestros.ts';
import { defectosDePublicacion } from '../repo/reglas-publicacion.ts';

export interface Orden {
  /** Raíz del repositorio. */
  readonly repositorio: string;
  readonly entorno: Readonly<Record<string, string | undefined>>;
  readonly comprobar: boolean;
}

export interface Resultado {
  readonly codigo: 0 | 1;
  readonly lineas: readonly string[];
}

const MAXIMO_A_LA_VISTA = 40;
const cifra = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });

const fallos = (problemas: readonly string[]): readonly string[] => {
  const vista = problemas.slice(0, MAXIMO_A_LA_VISTA).map((problema) => `✗ ${problema}`);
  const resto = problemas.length - vista.length;
  return resto > 0 ? [...vista, `… y ${cifra.format(resto)} más.`] : vista;
};

function contar(n: number, singular: string, plural: string): string {
  return `${cifra.format(n)} ${n === 1 ? singular : plural}`;
}

function defectosDeLaGuardia(archivos: Archivos): readonly string[] {
  return [...archivos].flatMap(([nombre, texto]) => {
    const ruta = `${CARPETA_DE_LA_INSTANTANEA}/${nombre}`;
    const defectos = defectosDePublicacion({ ruta, bytes: Buffer.byteLength(texto), texto });
    return defectos.map((defecto) => `${ruta}: ${defecto}`);
  });
}

async function comprobarElSello(carpeta: string): Promise<Resultado> {
  const aviso = 'Sin biblioteca: se comprueba el sello de la instantánea, no si coincide con los maestros.';
  const leida = leerInstantanea(await leerCarpeta(carpeta));
  if (!leida.ok) return { codigo: 1, lineas: [aviso, ...fallos(leida.problemas)] };
  return { codigo: 0, lineas: [aviso, '✓ El sello de la instantánea es correcto.'] };
}

export async function instantanea({ repositorio, entorno, comprobar }: Orden): Promise<Resultado> {
  const carpeta = join(repositorio, CARPETA_DE_LA_INSTANTANEA);
  const raiz = localizarBiblioteca(entorno, repositorio);
  if (raiz === null) {
    if (comprobar) return comprobarElSello(carpeta);
    const donde =
      entorno['BIBLIOTECA_RAIZ'] === undefined || entorno['BIBLIOTECA_RAIZ'] === ''
        ? 'no hay un CATALOGO_MAESTRO.json en esta carpeta ni en las de encima'
        : 'BIBLIOTECA_RAIZ no apunta a una carpeta con CATALOGO_MAESTRO.json';
    return {
      codigo: 1,
      lineas: [`✗ No encuentro la biblioteca: ${donde}, y sin ella no se puede regenerar la instantánea.`],
    };
  }

  const cabecera = `Biblioteca: ${raiz}`;
  const maestros = await leerMaestros(raiz);
  if (!maestros.ok) return { codigo: 1, lineas: [cabecera, ...fallos(maestros.problemas)] };
  const datos = proyectar(maestros.valor.catalogo, maestros.valor.grafo);
  const archivos = escribirInstantanea(datos, maestros.valor.huellas);
  const defectos = defectosDeLaGuardia(archivos);
  if (defectos.length > 0) {
    return {
      codigo: 1,
      lineas: [cabecera, ...fallos(defectos), 'No se ha escrito nada: el repositorio es público.'],
    };
  }

  if (comprobar) {
    const cambios = diferencias(archivos, await leerCarpeta(carpeta));
    if (cambios.length > 0) {
      return {
        codigo: 1,
        lineas: [
          cabecera,
          ...fallos(cambios),
          'La instantánea no está al día: se regenera con «pnpm instantanea».',
        ],
      };
    }
    return { codigo: 0, lineas: [cabecera, '✓ La instantánea coincide con los maestros.'] };
  }

  await rm(carpeta, { recursive: true, force: true });
  await mkdir(carpeta, { recursive: true });
  for (const [nombre, contenido] of archivos) await writeFile(join(carpeta, nombre), contenido);
  const resumen = [
    contar(datos.obras.length, 'obra', 'obras'),
    contar(datos.hitos.length, 'hito', 'hitos'),
    contar(datos.aristas.length, 'arista', 'aristas'),
    contar(datos.hiperaristas.length, 'hiperarista', 'hiperaristas'),
    contar(datos.rutas.length, 'ruta', 'rutas'),
  ].join(', ');
  return {
    codigo: 0,
    lineas: [
      cabecera,
      `✓ Instantánea regenerada en ${CARPETA_DE_LA_INSTANTANEA}: ${resumen} y ${contar(datos.carpetas.length, 'carpeta', 'carpetas')}.`,
    ],
  };
}
