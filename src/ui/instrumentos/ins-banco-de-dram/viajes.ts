/** Lo que se mueve en un paso: una fila entera entre sus celdas y el búfer, y 64 bytes hacia el procesador. */
import type { mesaDelBanco } from '#dominio/instrumentos/ins-banco-de-dram/instrumento.ts';
import { miles } from '#dominio/instrumentos/ins-banco-de-dram/textos.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-banco-de-dram/tipos.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { golpeadas, nombreDelBufer } from './geometria.ts';

interface Paso {
  readonly sucesos: PropsDeVista<typeof mesaDelBanco>['sucesos'];
  readonly estado: Estado;
}

function delSuceso(suceso: Suceso, { configuracion }: Estado): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'abierta':
      return [
        {
          desde: `fila-${suceso.fila}`,
          hacia: nombreDelBufer(configuracion, suceso.fila),
          que: `fila ${miles(suceso.fila)}`,
        },
      ];
    case 'cerrada':
      return [
        {
          desde: nombreDelBufer(configuracion, suceso.fila),
          hacia: `fila-${suceso.fila}`,
          que: `fila ${miles(suceso.fila)}`,
        },
      ];
    case 'leida':
      return [
        {
          desde: nombreDelBufer(configuracion, suceso.atendida.fila),
          hacia: `peticion-${suceso.atendida.numero}`,
          que: '64 bytes',
        },
      ];
    case 'golpeadas':
      return golpeadas(suceso.filas).map(([fila, vecina]) => ({
        desde: `fila-${fila}`,
        hacia: `fila-${vecina}`,
        que: `${miles(suceso.veces)} golpes`,
      }));
    case 'repasadas':
      return [{ desde: 'controlador', hacia: 'banco', que: 'repaso' }];
    case 'pedida':
      return [
        {
          desde: 'procesador',
          hacia: `peticion-${suceso.peticion.numero}`,
          que: `fila ${miles(suceso.peticion.fila)}`,
        },
      ];
    case 'estropeada':
    case 'adelantada':
    case 'no-procede':
      return [];
  }
}

export const viajes = ({ sucesos, estado }: Paso): readonly Viaje[] =>
  sucesos.flatMap((suceso) => delSuceso(suceso, estado));
