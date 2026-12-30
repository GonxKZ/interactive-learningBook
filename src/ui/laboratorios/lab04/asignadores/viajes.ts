/** Qué se mueve en cada paso: lo pedido, de la orden a su bloque, y lo que `realloc` copia. */
import { examinarPieza, idDeOrden } from '#dominio/laboratorios/lab04/asignadores/piezas.ts';
import type {
  EstadoDeAsignadores,
  SucesoDeAsignadores,
} from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import { numero } from '#dominio/laboratorios/lab04/comun/textos.ts';
import type { Viaje } from '../../../laboratorio/vista.ts';

interface Paso {
  readonly sucesos: readonly SucesoDeAsignadores[];
  readonly anterior: EstadoDeAsignadores;
  readonly estado: EstadoDeAsignadores;
}

/** La orden que se está atendiendo. Si la acaba de escribir el lector, todavía no estaba en el programa. */
function deDonde({ anterior, estado }: Paso): string {
  const orden = estado.ordenes[estado.empezadas - 1];
  const suya = orden === undefined ? 'programa' : idDeOrden(orden);
  return examinarPieza(anterior, suya) === null ? 'programa' : suya;
}

export function viajesDe(paso: Paso): readonly Viaje[] {
  const { sucesos, anterior, estado } = paso;
  const desde = deDonde(paso);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'hecho' || suceso.hecho.tipo !== 'entrega') return [];
    const { id, pedidos } = suceso.hecho;
    return suceso.piezas
      .filter((pieza) => pieza.endsWith(`/bloque/${id}`) && examinarPieza(estado, pieza) !== null)
      .filter((pieza) => examinarPieza(anterior, pieza) === null)
      .map((hacia) => ({ desde, hacia, que: numero(pedidos) }));
  });
}
