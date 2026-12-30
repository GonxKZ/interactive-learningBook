/** Lo que se escribe: un programa entero, y su última línea es la llamada. */
import type { Configuracion } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/instrumento.ts';
import { leerPrograma, partir } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/programa.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'Tu programa',
    ayuda:
      'La última línea es la llamada. Antes van las funciones, seis como mucho, y las variables y las clases que hagan falta.',
    renglones: 6,
    leer: ({ funciones, llamada }) => `${funciones}\n${llamada}`,
    poner: (_, texto) => {
      const { funciones, llamada } = partir(texto);
      const leido = leerPrograma(funciones, llamada);
      return 'error' in leido ? leido : { funciones, llamada };
    },
  },
];
