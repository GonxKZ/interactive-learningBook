/** Las tablas tal como las pide la marcha: qué monta, qué planea y qué toca. */
import { normalizarGeometria } from '../comun/geometria.ts';
import type { Estructura } from '../comun/marcha.ts';
import type { Paso, Resultado } from './hechos.ts';
import { iniciarTabla, normalizar } from './modelo.ts';
import type { EstadoDeTabla, Operacion } from './modelo.ts';
import { aplicarPaso, aplicarPlan, motivoParaNoHacer, planear } from './planes.ts';
import { explicarMotivo } from './relato.ts';
import type { Configuracion } from './tipos.ts';

/** Guarda una clave sin contar lo que cuesta, si cabe. */
function guardar(estado: EstadoDeTabla, clave: number): EstadoDeTabla {
  const operacion: Operacion = { tipo: 'poner', clave };
  return motivoParaNoHacer(estado, operacion) === null
    ? aplicarPlan(estado, planear(estado, operacion))
    : estado;
}

export const estructura: Estructura<Configuracion, EstadoDeTabla, Operacion, Paso, Resultado> = {
  montar: ({ inicial, programa, geometria, ...forma }) => ({
    datos: inicial.reduce(guardar, iniciarTabla(normalizar(forma))),
    programa,
    // Las tablas se han pensado para líneas de 64 bytes, y el sondeo se cuenta línea a línea.
    geometria: normalizarGeometria({ ...geometria, bytesPorLinea: 64 }),
  }),
  motivo: (datos, operacion) => {
    const motivo = motivoParaNoHacer(datos, operacion);
    return motivo === null ? null : explicarMotivo(motivo);
  },
  planear,
  accesos: (_, { accesos }) => accesos,
  aplicar: aplicarPaso,
};
