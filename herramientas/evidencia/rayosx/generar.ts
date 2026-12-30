/** Generar las capas de unos rayos X, juzgarlas y guardarlas en capas.json. */
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CapaDeRayosX, RayosX } from '#dominio/evidencia/evidencia.ts';
import { jsonCanonico } from '#dominio/evidencia/huella.ts';
import { defectosDeRadiografia } from '#dominio/evidencia/radiografia.ts';
import { defectosDeRayosX } from '#dominio/evidencia/rayosx.ts';
import { carpetaDeRayosX, leerRayosX } from '#infra/evidencia/rayosx.ts';
import type { Entorno } from '../aislamiento.ts';
import type { Desenlace } from '../reparto.ts';
import { versiones } from '../versiones.ts';
import { generarCapas, programasDe } from './capas.ts';
import { NoSePuedeRadiografiar } from './compilar.ts';

/** Lo guardado y lo nuevo son lo mismo si solo cambia la fecha. */
const sinFecha = ({ generado: _, ...resto }: RayosX): string => jsonCanonico(resto);

/** Una línea de cada capa por línea del archivo, para que un cambio se pueda leer en el historial. */
export function escribirCapas({ capas, ...resto }: RayosX): string {
  const cabecera = JSON.stringify(resto).slice(0, -1);
  const escritas = capas.map(({ lineas, ...capa }: CapaDeRayosX) => {
    const suya = JSON.stringify(capa).slice(0, -1);
    return `${suya},"lineas":[\n${lineas.map((linea) => JSON.stringify(linea)).join(',\n')}\n]}`;
  });
  return `${cabecera},"capas":[\n${escritas.join(',\n')}\n]}\n`;
}

export async function generarRayosX(
  entorno: Entorno,
  raiz: string,
  id: string,
  forzar: boolean,
): Promise<Desenlace> {
  const lectura = await leerRayosX(raiz, id);
  if (!lectura.bien) return { clase: 'fallo', errores: lectura.defectos };
  const { manifiesto, codigo, huella, capas: guardadas } = lectura.carpeta;
  const delManifiesto = defectosDeRayosX(lectura.carpeta);
  if (delManifiesto.length > 0 || codigo === null || huella === null) {
    return { clase: 'fallo', errores: delManifiesto };
  }
  const defectos = defectosDeRadiografia(lectura.carpeta);
  if (!forzar && defectos.length === 0) return { clase: 'al-dia' };
  const anterior =
    guardadas.estado === 'leido' && guardadas.valor.huella === huella.valor ? guardadas.valor : null;
  // Si las capas son de este código, lo que falla es una nota, y eso no se arregla compilando otra vez.
  if (!forzar && anterior?.id === id) return { clase: 'fallo', errores: defectos };

  const origen = carpetaDeRayosX(raiz, id);
  const copia = await mkdtemp(join(tmpdir(), 'estratos-rayosx-'));
  let nuevas: RayosX;
  try {
    await cp(join(origen, manifiesto.archivo), join(copia, manifiesto.archivo));
    const herramientas = await versiones(entorno, programasDe(manifiesto), false);
    nuevas = {
      id: manifiesto.id,
      huella: huella.valor,
      huellas: huella.fuentes,
      generado: new Date().toISOString(),
      herramientas,
      capas: await generarCapas(entorno, copia, { manifiesto, codigo, herramientas }),
    };
  } catch (error) {
    if (error instanceof NoSePuedeRadiografiar) return { clase: 'fallo', errores: [error.message] };
    throw error;
  } finally {
    await rm(copia, { recursive: true, force: true });
  }
  if (anterior !== null && sinFecha(anterior) === sinFecha(nuevas)) {
    return defectos.length > 0
      ? { clase: 'fallo', errores: defectos }
      : { clase: 'guardado', cambios: false };
  }
  const ruta = join(origen, 'capas.json');
  const previo = await readFile(ruta, 'utf8').catch(() => null);
  await writeFile(ruta, escribirCapas(nuevas));
  // Una nota que no encuentra su línea no estropea las capas: se guardan, y se le enseña al autor qué hay.
  const relectura = await leerRayosX(raiz, id);
  const despues = relectura.bien ? defectosDeRadiografia(relectura.carpeta) : relectura.defectos;
  if (despues.length === 0) return { clase: 'guardado', cambios: true };
  const legible = relectura.bien && relectura.carpeta.capas.estado === 'leido';
  if (!legible || despues.some((defecto) => defecto.startsWith('capas.json'))) {
    if (previo === null) await rm(ruta, { force: true });
    else await writeFile(ruta, previo);
  }
  return { clase: 'fallo', errores: despues };
}
