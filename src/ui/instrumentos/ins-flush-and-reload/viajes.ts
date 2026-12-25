/** La víctima lee una línea, y no se ve cuál. De cada una que se mide sale lo que ha tardado. */
import type { Suceso } from '#dominio/instrumentos/ins-flush-and-reload/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajesDe = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'actua') return [{ desde: 'victima', hacia: 'cache', que: '?' }];
    if (suceso.tipo !== 'medir') return [];
    return [{ desde: `linea/${suceso.linea}`, hacia: 'reloj', que: String(suceso.medida.ciclos) }];
  });
