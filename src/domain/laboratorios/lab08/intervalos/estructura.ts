/** Las cinco maneras tal como las pide la marcha: qué montan, qué planean y qué tocan. */
import { normalizarGeometria } from '../comun/geometria.ts';
import type { Estructura } from '../comun/marcha.ts';
import type { Paso, Resultado } from './hechos.ts';
import { LINEA, construir, elementosDe, normalizar } from './modelo.ts';
import type { EstadoDeIntervalos, Operacion } from './modelo.ts';
import { aplicarPaso, motivoParaNoHacer, planear } from './planes.ts';
import { explicarMotivo } from './relato.ts';
import type { Configuracion } from './tipos.ts';

export const estructura: Estructura<Configuracion, EstadoDeIntervalos, Operacion, Paso, Resultado> = {
  montar: ({ programa, geometria, ...forma }) => ({
    datos: construir(normalizar(forma)),
    programa,
    geometria: normalizarGeometria({ ...geometria, bytesPorLinea: LINEA }),
  }),
  motivo: (datos, operacion) => {
    const motivo = motivoParaNoHacer(datos, operacion);
    return motivo === null ? null : explicarMotivo(motivo, elementosDe(datos.forma));
  },
  planear,
  accesos: (_, { accesos }) => accesos,
  aplicar: aplicarPaso,
};
