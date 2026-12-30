/** Lo que se puede cambiar antes de empezar: el número, escrito como lo pide cada escena. */
import type { ConfiguracionDeBase } from '#dominio/instrumentos/ins-cambio-de-base/estado.ts';
import { casos, enBinario, enHexadecimal } from '#dominio/instrumentos/ins-cambio-de-base/representacion.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const DE_UN_BYTE = { clase: 'numero', minimo: 0, maximo: casos(8) - 1 } as const;
const elPatron = {
  // Si el número tiene más bits, el byte de la derecha.
  leer: ({ patron }: ConfiguracionDeBase): number => patron % casos(8),
  poner: (configuracion: ConfiguracionDeBase, patron: number): ConfiguracionDeBase => ({
    ...configuracion,
    patron,
  }),
};

export const ajustes: readonly Ajuste<ConfiguracionDeBase>[] = [
  {
    ...DE_UN_BYTE,
    ...elPatron,
    id: 'numero',
    rotulo: 'El número',
    disponible: ({ metodo }) => metodo === 'restos',
  },
  {
    ...DE_UN_BYTE,
    ...elPatron,
    id: 'byte',
    rotulo: 'El byte',
    escribir: (patron) => enBinario(patron, 8),
    disponible: ({ metodo }) => metodo === 'pesos',
  },
  {
    clase: 'texto',
    id: 'huella',
    rotulo: 'El número, en hexadecimal',
    ayuda: 'Con `0x` delante o sin él, y ocho cifras como mucho.',
    renglones: 1,
    disponible: ({ metodo }) => metodo === 'grupos',
    leer: ({ patron, anchura }) => enHexadecimal(patron, anchura),
    poner: (configuracion, escrito) => {
      const cifras = /^\s*(?:0x)?([\da-f]+)\s*$/iu.exec(escrito)?.[1];
      if (cifras === undefined)
        return { error: 'Solo valen las cifras del 0 al 9 y las letras de la «a» a la «f».' };
      const patron = Number.parseInt(cifras, 16);
      return patron < casos(configuracion.anchura)
        ? { ...configuracion, patron }
        : {
            error: `Con ${String(configuracion.anchura)} bits caben ${String(configuracion.anchura / 4)} cifras.`,
          };
    },
  },
];
