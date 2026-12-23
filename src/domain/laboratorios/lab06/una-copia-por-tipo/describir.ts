/** Cómo se llama cada acción antes de hacerla. */
import { quedanUsos } from './estado.ts';
import type { Estado } from './estado.ts';
import { enGeneral } from './nombres.ts';
import type { Accion } from './sucesos.ts';

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'paso': {
      const uso = estado.configuracion.usos[estado.compilados];
      if (uso !== undefined)
        return `Se compila la llamada con ${enGeneral(uso.tipo)} del archivo ${uso.archivo}`;
      return estado.enlazado ? 'No queda nada que compilar' : 'Se juntan los archivos en un programa';
    }
    case 'enlazar':
      if (estado.enlazado) return 'El programa ya está hecho';
      return quedanUsos(estado)
        ? 'Se intenta hacer el programa con llamadas sin compilar'
        : 'Se juntan los archivos en un programa';
    case 'usar':
      return `Se escribe otra llamada, con ${enGeneral(accion.con)}, en el archivo ${accion.archivo}`;
  }
}
