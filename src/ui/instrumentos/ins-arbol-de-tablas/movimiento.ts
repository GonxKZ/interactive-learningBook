/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import {
  LINEAS,
  PISOS,
  encimaDe,
  esPagina,
  lineaDe,
  tablaDe,
} from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import {
  LA_QUE_ENTRA,
  idDeLinea,
  idDeNumero,
  idDePagina,
} from '#dominio/instrumentos/ins-arbol-de-tablas/identificadores.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** El número de cada piso va a su línea, y al final la página, a la suya. */
export function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'baja' || suceso.tipo === 'crea') {
      const { pagina, tabla } = suceso;
      const piso = encimaDe(tabla.piso);
      const linea = lineaDe(pagina, piso);
      return [
        { desde: idDeNumero(piso), hacia: idDeLinea(tablaDe(pagina, piso), linea), que: String(linea) },
      ];
    }
    if (suceso.tipo !== 'puesta') return [];
    const { pagina } = suceso;
    const linea = lineaDe(pagina, 0);
    return [
      {
        desde: idDeNumero(0),
        hacia: idDeLinea(tablaDe(pagina, 0), linea),
        que: String(linea),
        tramo: [0, 0.5],
      },
      { desde: LA_QUE_ENTRA, hacia: idDePagina(pagina), que: 'datos', tramo: [0.5, 1] },
    ];
  });
}

/** Otra página a una distancia que cuesta una tabla más cada vez, y quitar la más alta. */
export function accionesDelLector({ paginas, tarea }: Estado): readonly Accion[] {
  const alta = paginas.at(-1);
  if (tarea !== null || alta === undefined) return [];
  const otras = PISOS.map((piso) => alta + LINEAS ** piso)
    .filter(esPagina)
    .map((pagina): Accion => ({ tipo: 'poner', pagina }));
  return [...otras, { tipo: 'quitar', pagina: alta }];
}
