/** Lo que se escribe: las funciones, con lo que haga falta declarar antes, y la llamada. */
import type { Configuracion } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/instrumento.ts';
import { leerPrograma } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/programa.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const siSeLee = (nueva: Configuracion): Configuracion | { readonly error: string } => {
  const leido = leerPrograma(nueva.funciones, nueva.llamada);
  return 'error' in leido ? leido : nueva;
};

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'funciones',
    rotulo: 'Las funciones',
    ayuda: 'Hasta seis. También puedes declarar variables y clases con sus constructores.',
    renglones: 5,
    leer: ({ funciones }) => funciones,
    poner: (configuracion, funciones) => siSeLee({ ...configuracion, funciones }),
  },
  {
    clase: 'texto',
    id: 'llamada',
    rotulo: 'La llamada',
    renglones: 1,
    leer: ({ llamada }) => llamada,
    poner: (configuracion, llamada) => siSeLee({ ...configuracion, llamada }),
  },
];
