/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import { sitioLibre } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Suceso } from '#dominio/instrumentos/ins-etiquetas-de-memoria/motor.ts';
import { idDeGrano, idDePuntero } from '#dominio/instrumentos/ins-etiquetas-de-memoria/narracion.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Al pedir, la etiqueta de la memoria se copia en el puntero. Al usarlo, la suya vuelve a compararse con ella. */
export function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'pedido':
        return suceso.granos.slice(0, 1).map((grano) => ({
          desde: idDeGrano(grano),
          hacia: idDePuntero(suceso.puntero),
          que: String(suceso.etiqueta),
        }));
      case 'usado':
        return [
          {
            desde: idDePuntero(suceso.puntero),
            hacia: idDeGrano(suceso.grano),
            que: String(suceso.delPuntero),
            tramo: [0, 0.6],
          },
          ...(suceso.caso === 'bien'
            ? []
            : [
                {
                  desde: idDeGrano(suceso.grano),
                  hacia: 'cuenta',
                  que: suceso.caso.endsWith('avisa') ? 'aviso' : 'nada',
                  tramo: [0.6, 1],
                } as const,
              ]),
        ];
      case 'liberado':
      case 'reutilizado':
      case 'liberar-dos-veces':
      case 'no-cabe':
      case 'sin-nombres':
      case 'no-hay-tal':
      case 'sin-dibujar':
      case 'ocupado':
        return [];
    }
  });
}

/**
 * Liberar el primero que siga vivo y, con el último que se liberó, reutilizar su sitio y volver a usarlo. Con etiquetas
 * cualesquiera puede volver a salir la misma, y el botón no cambiaría nada: ahí se reutiliza desde el guion.
 */
export function accionesDelLector(estado: Estado): readonly Accion[] {
  const vivo = estado.punteros.find((puntero) => puntero.vivo);
  const viejo = estado.punteros.findLast((puntero) => sitioLibre(estado, puntero));
  return [
    ...(viejo === undefined || estado.regla === 'cualquiera'
      ? []
      : [{ tipo: 'reutilizar', puntero: viejo.nombre } as const]),
    ...(viejo === undefined ? [] : [{ tipo: 'usar', puntero: viejo.nombre, byte: 0 } as const]),
    ...(vivo === undefined ? [] : [{ tipo: 'liberar', puntero: vivo.nombre } as const]),
  ];
}
