/** El truco y la palabra, que se escribe en hexadecimal. */
import type { Configuracion } from '#dominio/instrumentos/ins-truco-de-bits/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const TRUCOS = [
  { valor: 'quitar', rotulo: 'Quitar el 1 más bajo' },
  { valor: 'aislar', rotulo: 'Quedarse con él' },
  { valor: 'potencia', rotulo: 'Siguiente potencia de dos' },
  { valor: 'byte-a-cero', rotulo: 'Buscar un byte a cero' },
  { valor: 'sin-el-no', rotulo: 'Lo mismo, sin el ~x' },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'truco',
    rotulo: 'El truco',
    opciones: TRUCOS,
    leer: ({ truco }) => truco,
    poner: (configuracion, valor) => ({
      ...configuracion,
      truco: TRUCOS.find((uno) => uno.valor === valor)?.valor ?? configuracion.truco,
    }),
  },
  {
    clase: 'texto',
    id: 'palabra',
    rotulo: 'La palabra',
    ayuda: 'En hexadecimal, hasta ocho cifras. El 37 es 25.',
    renglones: 1,
    leer: ({ palabra }) => palabra.toString(16),
    poner: (configuracion, escrita) => {
      const cifras = escrita.replaceAll(/\s/gu, '').replace(/^0x/iu, '');
      return /^[0-9a-f]{1,8}$/iu.test(cifras)
        ? { ...configuracion, palabra: Number.parseInt(cifras, 16) }
        : { error: 'Escribe de una a ocho cifras hexadecimales, como 25 o b40.' };
    },
  },
];
