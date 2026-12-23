/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import {
  caminoDeFila,
  fisicaDe,
  loQueToca,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import type { Estado } from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import type { Accion, Suceso } from '#dominio/instrumentos/ins-recorrido-bidimensional/motor.ts';
import {
  idDeFila,
  idDelHipervisor,
  idDelInvitado,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/narracion.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const FISICAS = 'guardado/fisicas';
const TABLAS = 'guardado/tablas';

/** Cada tabla da un número, y ese número lleva a la siguiente. Los del mismo paso van uno detrás de otro. */
export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  let suya = 0;
  const todos = sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'lee-del-hipervisor': {
        const { fila, nivel, marco } = suceso;
        suya = fila;
        return marco === null
          ? []
          : [{ desde: idDelHipervisor(fila, nivel), hacia: idDeFila(fila), que: String(marco) }];
      }
      case 'lee-del-invitado':
        return [
          { desde: idDelInvitado(suceso.fila), hacia: idDeFila(suceso.fila + 1), que: String(suceso.da) },
        ];
      case 'apunta-la-fisica':
        return [{ desde: idDeFila(suya), hacia: FISICAS, que: `${suceso.fisica} → ${suceso.marco}` }];
      case 'apunta-la-tabla':
        return [{ desde: idDeFila(suceso.fila), hacia: TABLAS, que: String(suceso.fisica) }];
      case 'conoce-la-tabla':
        return [
          {
            desde: TABLAS,
            hacia: idDeFila(suceso.fila),
            que: String(fisicaDe(estado, caminoDeFila(estado, suceso.fila))),
          },
        ];
      case 'ya-se-sabe':
        return [{ desde: FISICAS, hacia: idDeFila(suceso.fila), que: String(suceso.marco) }];
      case 'llega':
      case 'empieza':
      case 'olvida':
      case 'nada-que-olvidar':
      case 'sin-acabar':
      case 'traducida':
      case 'terminado':
        return [];
    }
  });
  return todos.map((viaje, lugar) => ({
    ...viaje,
    tramo: [lugar / todos.length, (lugar + 1) / todos.length],
  }));
}

/** Leer de golpe lo que queda de la fila, y olvidar lo guardado. */
export function accionesDelLector(estado: Estado): readonly Accion[] {
  const toca = loQueToca(estado);
  const quedan = toca === null ? 0 : (estado.celdas[toca.fila]?.length ?? 0) - toca.columna;
  return [
    ...(quedan > 1 ? [{ tipo: 'acabar-la-fila' } as const] : []),
    ...(estado.fisicas.length + estado.tablas.length > 0 ? [{ tipo: 'olvidar' } as const] : []),
  ];
}
