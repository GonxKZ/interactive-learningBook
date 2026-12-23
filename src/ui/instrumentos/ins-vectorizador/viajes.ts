/** Al leer, cada número va del array a su carril. Al escribir vuelve, con 1 más. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajesDe = ({
  sucesos,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior?: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'lee')
      return suceso.carriles.map(({ de, valor }, carril) => ({
        desde: `array/${de}`,
        hacia: `registro/${carril}`,
        que: String(valor),
      }));
    if (suceso.tipo !== 'escribe') return [];
    return suceso.escritos.map(({ valor }, carril) => ({
      desde: `registro/${carril}`,
      hacia: `array/${suceso.desde + carril}`,
      que: String(valor),
    }));
  });
