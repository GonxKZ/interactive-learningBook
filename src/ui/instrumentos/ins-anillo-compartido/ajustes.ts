/** Si hay barrera, y lo que marcan los contadores al empezar. */
import type { Configuracion } from '#dominio/instrumentos/ins-anillo-compartido/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const EMPIEZAN = [0, 2 ** 32 - 2];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'activar',
    id: 'barrera',
    rotulo: 'La cola se escribe con barrera',
    leer: ({ barrera }) => barrera,
    poner: (configuracion, barrera) => ({ ...configuracion, barrera }),
  },
  {
    clase: 'elegir',
    id: 'empiezan',
    rotulo: 'Los contadores empiezan en',
    opciones: EMPIEZAN.map((valor) => ({ valor: String(valor), rotulo: numeroEscrito(valor) })),
    leer: ({ empiezan }) => String(empiezan),
    poner: (configuracion, valor) => ({
      ...configuracion,
      empiezan: EMPIEZAN.find((uno) => String(uno) === valor) ?? configuracion.empiezan,
    }),
  },
];

export const ajustables = ['sin-barrera'];
