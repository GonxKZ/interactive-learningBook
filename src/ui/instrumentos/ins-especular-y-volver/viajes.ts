/** El dato va a quien hace la suma. Al compilar, lo que ha visto el intérprete pasa a ser lo que supone el código. */
import type { Suceso } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Lo que pasa en cada suceso, de una pieza a otra. La llamada viene escrita como código, con sus comillas. */
function recorridoDe(suceso: Suceso): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'interpreta':
      return [{ desde: 'llamadas/siguiente', hacia: 'interprete', que: suceso.llamada.slice(1, -1) }];
    case 'corre':
      return [{ desde: 'llamadas/siguiente', hacia: 'codigo/supuesto', que: suceso.llamada.slice(1, -1) }];
    case 'compila':
      return [{ desde: 'interprete/apunte', hacia: 'codigo/supuesto', que: suceso.supone }];
    case 'vuelve':
      return [
        { desde: 'llamadas/siguiente', hacia: 'codigo', que: suceso.llamada.slice(1, -1) },
        { desde: 'codigo', hacia: 'interprete', que: suceso.llamada.slice(1, -1) },
      ];
    case 'no-queda':
      return [];
  }
}

export function viajesDe({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  const seguidos = sucesos.flatMap(recorridoDe);
  if (seguidos.length < 2) return seguidos;
  // Van uno detrás de otro, y se reparten el paso.
  return seguidos.map((viaje, i) => ({
    ...viaje,
    tramo: [i / seguidos.length, (i + 1) / seguidos.length],
  }));
}
