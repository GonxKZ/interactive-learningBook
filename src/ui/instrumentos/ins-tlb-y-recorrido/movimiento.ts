/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import { hueco, idDePagina } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const PAGINA = 'direccion/pagina';

/**
 * El número de la página busca su traducción. Si está, el marco lleva derecho a los datos; si no, primero hay que
 * pasar por las tablas.
 */
export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  const marcoDe = (lugar: number): string => String(estado.entradas[lugar]?.marco ?? '');
  const falla = sucesos.some(({ tipo }) => tipo === 'fallo');
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'fallo':
        return [{ desde: PAGINA, hacia: 'tablas', que: String(suceso.pagina), tramo: [0, 0.4] }];
      case 'apunta': {
        const que = marcoDe(suceso.hueco);
        return [
          { desde: 'tablas', hacia: hueco(suceso.hueco), que, tramo: [0.4, 0.7] },
          { desde: hueco(suceso.hueco), hacia: idDePagina(suceso.pagina), que, tramo: [0.7, 1] },
        ];
      }
      case 'acierto':
        // Los que vienen detrás de un fallo, en el mismo paso, ya no buscan nada.
        return falla
          ? []
          : [
              { desde: PAGINA, hacia: hueco(suceso.hueco), que: String(suceso.pagina), tramo: [0, 0.5] },
              {
                desde: hueco(suceso.hueco),
                hacia: idDePagina(suceso.pagina),
                que: marcoDe(suceso.hueco),
                tramo: [0.5, 1],
              },
            ];
      case 'recorre':
      case 'vacia':
      case 'ya-vacia':
      case 'invalida':
      case 'no-estaba':
      case 'terminado':
        return [];
    }
  });
}

/** Vaciar la TLB, e invalidar la página que se acaba de leer. */
export function accionesDelLector({ entradas, ultimo }: Estado): readonly Accion[] {
  if (entradas.every((entrada) => entrada === null)) return [];
  const suya = entradas.some((entrada) => entrada !== null && entrada.pagina === ultimo?.pagina);
  return [
    { tipo: 'vaciar' },
    ...(suya && ultimo !== null ? [{ tipo: 'invalidar', pagina: ultimo.pagina } as const] : []),
  ];
}
