/** Lectura de JSON con un esquema de Zod y un error que dice qué datos fallan. */
import { type z } from 'zod';

/** Devuelve `datos` si encajan en `esquema`; si no, lanza un error que nombra cada ruta que falla. */
export function leerConEsquema<E extends z.ZodType>(esquema: E, datos: unknown, que: string): z.output<E> {
  const lectura = esquema.safeParse(datos);
  if (lectura.success) return lectura.data;
  const rutas = lectura.error.issues.map((fallo) => fallo.path.map(String).join('.'));
  throw new Error(`${que} no tiene la forma esperada en «${rutas.join('», «')}».`);
}
