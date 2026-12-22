/** La estructura del conjunto tal como la pide la marcha: qué monta, qué planea y qué toca. */
import { normalizarGeometria } from '../comun/geometria.ts';
import type { Estructura } from '../comun/marcha.ts';
import { accesosDe, disposicionDe, iniciarConjunto, normalizar } from './modelo.ts';
import type { EstadoDelConjunto, Operacion } from './modelo.ts';
import { aplicarPaso, aplicarPlan, motivoParaNoHacer, planear } from './planes.ts';
import type { Paso, Resultado } from './planes.ts';
import { explicarMotivo } from './relato.ts';
import type { Configuracion } from './tipos.ts';

/** Hace una operación entera sin contar lo que cuesta, si se puede hacer. */
const hacer = (estado: EstadoDelConjunto, operacion: Operacion): EstadoDelConjunto =>
  motivoParaNoHacer(estado, operacion) === null ? aplicarPlan(estado, planear(estado, operacion)) : estado;

export const estructura: Estructura<Configuracion, EstadoDelConjunto, Operacion, Paso, Resultado> = {
  montar: ({ inicial, programa, geometria, ...forma }) => ({
    datos: inicial.reduce(hacer, iniciarConjunto(normalizar(forma))),
    programa,
    geometria: normalizarGeometria({ ...geometria, bytesPorLinea: 64 }),
  }),
  motivo: (datos, operacion) => {
    const motivo = motivoParaNoHacer(datos, operacion);
    return motivo === null ? null : explicarMotivo(datos, motivo);
  },
  planear,
  accesos: ({ configuracion }, { toques }) => accesosDe(disposicionDe(configuracion), toques),
  aplicar: aplicarPaso,
};
