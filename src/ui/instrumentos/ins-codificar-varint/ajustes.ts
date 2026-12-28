/** El número que se escribe. En la escena de los negativos vale para las dos historias. */
import { leerNumero } from '#dominio/instrumentos/ins-codificar-varint/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-codificar-varint/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'numero',
    rotulo: 'El número',
    renglones: 1,
    leer: ({ numero }) => numero.replace('-', '−'),
    poner: (configuracion, texto) => {
      const { como } = configuracion;
      const numero = leerNumero(texto, como);
      if (numero !== null) return { ...configuracion, numero: numero.toString() };
      return {
        error:
          como === 'uint64'
            ? 'Tiene que ser un entero de 0 a 18446744073709551615, sin decimales ni signo.'
            : 'Tiene que ser un entero de −2147483648 a 2147483647, sin decimales.',
      };
    },
  },
];

export const ajustables = ['una-edad', 'menos-dos'];
