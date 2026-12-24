/**
 * La evidencia del repositorio, tal como la ve el libro al construirse.
 *
 * Cada petición lee el disco otra vez: así el servidor de desarrollo ve al momento un resultado
 * recién generado. Lo que no se puede mostrar con garantías es un error que detiene la construcción
 * y dice cómo arreglarlo; nunca se muestra un resultado viejo.
 */
import { EvidenciaPendiente } from '#aplicacion/libro/evidencia-pendiente.ts';
import type { EjemploComprobado, Evidencia } from '#aplicacion/libro/libro.ts';
import type { IdEjemplo, IdRayosX } from '#dominio/compartido/identificadores.ts';
import { defectosDeEjemplo } from '#dominio/evidencia/defectos.ts';
import { conComentarios, defectosDeEjecucion } from '#dominio/evidencia/ejecucion.ts';
import type { Ejecucion, Medicion, RayosX } from '#dominio/evidencia/evidencia.ts';
import { conPalabrasDeHoy, defectosDeMedicion } from '#dominio/evidencia/medicion.ts';
import { defectosDeRadiografia, radiografia } from '#dominio/evidencia/radiografia.ts';
import { leerEjemplo, nombresDeEstaMaquina } from './carpetas.ts';
import { leerEjecucion } from './ejecuciones.ts';
import { leerMedicion } from './mediciones.ts';
import { leerRayosX } from './rayosx.ts';

export interface OpcionesDeEvidencia {
  /** Carpeta raíz del repositorio. Por omisión, la carpeta desde la que se ejecuta. */
  readonly raiz?: string;
  /** Nombres que no pueden aparecer en lo guardado. Por omisión, el de quien ejecuta y el de su máquina. */
  readonly nombresDeLaMaquina?: readonly string[];
}

export class EvidenciaInservible extends Error {
  override readonly name = 'EvidenciaInservible';
  readonly defectos: readonly string[];

  constructor(que: string, defectos: readonly string[]) {
    super(`${que} no se puede mostrar:\n${defectos.map((defecto) => `  - ${defecto}`).join('\n')}`);
    this.defectos = defectos;
  }
}

export function abrirEvidencia(opciones: OpcionesDeEvidencia = {}): Evidencia {
  const raiz = opciones.raiz ?? process.cwd();
  const nombres = opciones.nombresDeLaMaquina ?? nombresDeEstaMaquina();

  const ejemplo = async (id: IdEjemplo): Promise<EjemploComprobado> => {
    const que = `El ejemplo «${id}»`;
    const lectura = await leerEjemplo(raiz, id, nombres);
    if (!lectura.bien) throw new EvidenciaInservible(que, lectura.defectos);
    const defectos = defectosDeEjemplo(lectura.carpeta);
    const { resultado } = lectura.carpeta;
    if (defectos.length > 0 || resultado.estado !== 'leido') throw new EvidenciaInservible(que, defectos);
    return { manifiesto: lectura.carpeta.manifiesto, resultado: resultado.valor, fuentes: lectura.fuentes };
  };

  const ejecucion = async (id: IdEjemplo): Promise<Ejecucion> => {
    const que = `La ejecución de «${id}»`;
    const lectura = await leerEjecucion(raiz, id, nombres);
    if (!lectura.bien) throw new EvidenciaInservible(que, lectura.defectos);
    const { manifiesto, fuentes, ejecucion: grabada } = lectura.carpeta;
    if (manifiesto.ejecucion === undefined)
      throw new EvidenciaInservible(que, ['su manifiesto no tiene la clave «ejecucion»']);
    const defectos = defectosDeEjecucion(lectura.carpeta);
    if (defectos.length > 0 || grabada.estado !== 'leido') throw new EvidenciaInservible(que, defectos);
    return conComentarios(grabada.valor, manifiesto, fuentes);
  };

  const rayosX = async (id: IdRayosX): Promise<RayosX> => {
    const que = `La radiografía «${id}»`;
    const lectura = await leerRayosX(raiz, id, nombres);
    if (!lectura.bien) throw new EvidenciaInservible(que, lectura.defectos);
    if (lectura.carpeta.capas.estado === 'falta')
      throw new EvidenciaPendiente(`${que} todavía no tiene sus capas: genéralas con «pnpm rayosx ${id}»`);
    const defectos = defectosDeRadiografia(lectura.carpeta);
    const completa = radiografia(lectura.carpeta);
    if (defectos.length > 0 || completa === null) throw new EvidenciaInservible(que, defectos);
    return completa;
  };

  const medicion = async (id: IdEjemplo): Promise<Medicion> => {
    const que = `La medición de «${id}»`;
    const lectura = await leerMedicion(raiz, id, nombres);
    if (!lectura.bien) throw new EvidenciaInservible(que, lectura.defectos);
    const { manifiesto, medidas } = lectura.carpeta;
    if (manifiesto.medicion === undefined)
      throw new EvidenciaInservible(que, ['su manifiesto no tiene la clave «medicion»']);
    const defectos = defectosDeMedicion(lectura.carpeta);
    if (medidas.estado === 'falta')
      throw new EvidenciaPendiente(`${que} está pendiente: ${defectos.join('; ')}`);
    if (defectos.length > 0 || medidas.estado !== 'leido') throw new EvidenciaInservible(que, defectos);
    return conPalabrasDeHoy(medidas.valor, manifiesto);
  };

  return { ejemplo, ejecucion, rayosX, medicion };
}
