/** Mesa del tejado: contra qué parte de la GPU choca un programa y qué hay que cambiarle para que suba. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal } from '../comun/cifras.ts';
import { ESCENAS } from './escenas.ts';
import { ALCANZA, NORMAL, TEJADOS } from './medidas.ts';
import { motorDeTecho } from './motor.ts';
import type { AccionDeTecho, ConfiguracionDeTecho, EstadoDeTecho } from './motor.ts';
import type { Maquina } from './punto.ts';
import type { SucesoDeTecho } from './textos.ts';

/** La GPU de la máquina del libro, cuando no la frena ni el calor ni el consumo. */
export const MAQUINA: Maquina = {
  tejados: TEJADOS,
  momento: NORMAL,
  alcanza: ALCANZA,
};

export const mesaDeTecho: Mesa<ConfiguracionDeTecho, EstadoDeTecho, AccionDeTecho, SucesoDeTecho> = {
  ficha: {
    id: 'lab12/techo',
    titulo: 'Bajo el tejado',
    resumen:
      'Un programa corre en la GPU con un techo encima por cada cosa que necesita, y choca con el más bajo.',
    representa: [
      'La memoria, la L2, la L1 y las unidades trabajan a la vez, cada una con su caudal. El programa va tan deprisa como deje la que menos da para lo que pide.',
      'Cada punto es un programa que se ha ejecutado de verdad en la RTX 4070 Laptop de la máquina del libro, y los techos también están medidos en ella.',
      `El techo de cada parte es lo más que se le ha visto dar en un programa. El de la memoria son ${decimal(NORMAL.memoria, 0)} GB/s, que es también lo que permite su reloj. Los de los SM se dan a ${decimal(NORMAL.mhz, 0)} MHz. De cada programa se ha medido qué parte de su techo alcanza, que cambia muy poco con los relojes.`,
    ],
    omite: [
      'Lo que tarda en llegar un dato no aparece en el tejado. Los programas de la mesa tienen warps de sobra para esconderlo, salvo las teselas de 16, que se quedan lejos de su techo por eso.',
      'Los bytes de cada programa se cuentan leyendo su código. Los contadores de la GPU piden permisos de administrador, y no se han usado.',
      'Cuántas veces se aprovecha un dato en la L2 se calcula con 36 teselas en marcha, una por SM.',
      'Cerca de la esquina ningún programa llega al tejado: con lo justo de las dos cosas, cualquier retraso de una deja parada a la otra.',
    ],
    fuentes: [
      { recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3, p. 4 del PDF' },
      { recurso: '17-2020-yang-hierarchical-roofline-gpus-nersc', lugar: '§I, ec. (1), p. 1' },
      {
        recurso: '17-2022-nvidia-ada-lovelace-whitepaper',
        lugar: 'nota de la figura del AD102, p. 7 del PDF: dos unidades FP64 por SM',
      },
    ],
  },
  motor: motorDeTecho(MAQUINA),
  escenarios: ESCENAS,
};

export default registrar(mesaDeTecho);
