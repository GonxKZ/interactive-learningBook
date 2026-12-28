/** Lo que se mueve en cada paso: lo que un trozo lee, lo que recibe de otros, lo que cambia y lo que sale. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { buscar, variablesDe } from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';
import { idDeEvaluacion, idDeVariable } from '#dominio/instrumentos/ins-ordenes-posibles/textos.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'evaluada') return [];
    const una = buscar(anterior, suceso.cual);
    if (una === undefined) return [];
    const suya = idDeEvaluacion(una.id);
    const llegan = [
      ...una.lee.flatMap((cual) => {
        const vale = anterior.variables[cual];
        return vale === undefined || una.cambia.includes(cual)
          ? []
          : [{ desde: idDeVariable(cual), hacia: suya, que: String(vale) }];
      }),
      ...una.tras.flatMap((id) => {
        const vale = anterior.valores[id];
        return vale === undefined ? [] : [{ desde: idDeEvaluacion(id), hacia: suya, que: String(vale) }];
      }),
    ];
    const salen = [
      ...suceso.cambios.map(({ variable, despues }) => ({
        desde: suya,
        hacia: idDeVariable(variable),
        que: variablesDe(anterior)[variable]?.seLee?.[despues] ?? String(despues),
      })),
      ...(suceso.salida === null ? [] : [{ desde: suya, hacia: 'salida', que: suceso.salida }]),
    ];
    if (llegan.length === 0 || salen.length === 0) return [...llegan, ...salen];
    return [
      ...llegan.map((viaje): Viaje => ({ ...viaje, tramo: [0, 0.5] })),
      ...salen.map((viaje): Viaje => ({ ...viaje, tramo: [0.5, 1] })),
    ];
  });
}
