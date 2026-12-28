/** Lo que se mueve en cada paso, que son siempre lotes enteros. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { buferDe } from '#dominio/instrumentos/ins-calculadora-de-transferencias/motor.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-calculadora-de-transferencias/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export function viajes({
  sucesos,
  estado: { configuracion },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  const bufer = (lote: number): IdPieza => `bufer-${buferDe(configuracion, lote)}`;
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'no-procede') return [];
    const { lote } = suceso;
    const que = `lote ${lote}`;
    switch (suceso.tipo) {
      case 'sale':
        return [{ desde: 'memoria', hacia: 'cable', que }];
      case 'llega':
        return [{ desde: 'cable', hacia: configuracion.calculo === null ? 'tarjeta' : bufer(lote), que }];
      case 'empieza-el-calculo':
        return [{ desde: bufer(lote), hacia: 'calculo', que }];
      case 'calculado':
        return [{ desde: 'calculo', hacia: 'acabados', que }];
    }
  });
}
