/** Al contar, la partícula va a su cuenta. Al acumular, el sitio pasa de una cuenta a la siguiente. Al final, cada una va al suyo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Suceso } from '#dominio/instrumentos/ins-particulas-versiones/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const cuenta = (hilo: number, celda: number): IdPieza => `cuentas-${hilo}/celda-${celda}`;

function viajesDelSuceso(suceso: Suceso): readonly Viaje[] {
  if (suceso.tipo === 'cuenta')
    return suceso.movimientos.map(({ hilo, particula, celda }) => ({
      desde: `llegada/p-${particula}`,
      hacia: cuenta(hilo, celda),
      que: '+1',
    }));
  if (suceso.tipo === 'pone')
    return suceso.movimientos.map(({ particula, numero }) => ({
      desde: `llegada/p-${particula}`,
      hacia: `repartidas/sitio-${numero}`,
      que: String(particula),
    }));
  if (suceso.tipo !== 'acumula') return [];
  const { celda, empiezan } = suceso;
  return empiezan.flatMap((empieza, hilo): readonly Viaje[] => {
    const anterior =
      hilo > 0 ? cuenta(hilo - 1, celda) : celda > 0 ? cuenta(empiezan.length - 1, celda - 1) : null;
    if (anterior === null) return [];
    return [
      {
        desde: anterior,
        hacia: cuenta(hilo, celda),
        que: String(empieza),
        tramo: [hilo / empiezan.length, (hilo + 1) / empiezan.length],
      },
    ];
  });
}

export const viajesDe = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap(viajesDelSuceso);
