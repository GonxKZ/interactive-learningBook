/** Los árboles tal como los pide la marcha: qué montan, qué planean y qué tocan. */
import { normalizarGeometria } from '../comun/geometria.ts';
import type { Estructura } from '../comun/marcha.ts';
import type { Paso, Resultado } from './hechos.ts';
import { LINEA, normalizar } from './modelo.ts';
import type { EstadoDelArbol, Operacion } from './modelo.ts';
import { aplicarPaso, montar, motivoParaNoHacer, planear } from './planes.ts';
import { explicarMotivo } from './relato.ts';
import type { Configuracion } from './tipos.ts';

export const estructura: Estructura<Configuracion, EstadoDelArbol, Operacion, Paso, Resultado> = {
  montar: ({ inicial, programa, geometria, ...forma }) => ({
    datos: montar(normalizar(forma), inicial),
    programa,
    geometria: normalizarGeometria({ ...geometria, bytesPorLinea: LINEA }),
  }),
  motivo: (datos, operacion) => {
    const motivo = motivoParaNoHacer(datos, operacion);
    return motivo === null ? null : explicarMotivo(motivo);
  },
  planear,
  accesos: (_, { accesos }) => accesos,
  aplicar: aplicarPaso,
};
