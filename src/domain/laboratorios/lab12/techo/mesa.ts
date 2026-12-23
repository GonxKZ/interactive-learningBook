/** Mesa del tejado: contra qué parte de la GPU choca un programa y qué hay que cambiarle para que suba. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal } from '../comun/cifras.ts';
import { ESCENAS } from './escenas.ts';
import { ALCANZA, NORMAL, TEJADOS } from './medidas.ts';
import { motorDeTecho } from './motor.ts';
import type { AccionDeTecho, ConfiguracionDeTecho, EstadoDeTecho } from './motor.ts';
import { aLaVez } from './programa.ts';
import type { Maquina } from './punto.ts';
import type { SucesoDeTecho } from './textos.ts';

/** La GPU de la máquina del libro, con el reloj que llevaba en la mitad de las medidas. */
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
      'Está medido, en la RTX 4070 Laptop de la máquina del libro, lo que tarda cada programa y lo más que da cada parte de la GPU. Están calculados, leyendo el código, las operaciones y los bytes de cada programa, y con ellos los GB/s que mueve.',
      `La memoria da ${decimal(NORMAL.memoria, 0)} GB/s, de los 256 que permitiría su reloj. Las unidades podrían hacer 9216 operaciones con \`float\` por ciclo, y se las ha visto hacer ${decimal(TEJADOS.unidades.float.fma, 0)}.`,
      `Las cifras se dan a ${decimal(NORMAL.mhz, 0)} MHz, el reloj que llevaban los SM en la mitad de las medidas. De cada programa se guarda qué parte de su techo alcanzó, que cambia muy poco con el reloj.`,
    ],
    omite: [
      'Lo que tarda en llegar un dato no aparece en el tejado. Casi todos los programas tienen warps de sobra para esconderlo. Las teselas de 128 solo tienen 4 por planificador.',
      'Leyendo de 4 en 4 bytes, la L1 da la mitad que de 8 en 8, y así leen las teselas de 16. Repartidas por la matriz no llegan a ese techo ni al de la memoria, y no se ha medido por qué.',
      'Los contadores de la GPU, que dirían los bytes de cada programa sin tener que calcularlos, piden permisos de administrador. No se han usado.',
      `Cuántas veces se aprovecha un dato en la L2 se calcula con las teselas que caben a la vez en la GPU: ${decimal(aLaVez(32), 0)} de las de 16 o de 32, ${decimal(aLaVez(64), 0)} de las de 64 y ${decimal(aLaVez(128), 0)} de las de 128. Se supone que van todas al mismo paso.`,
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
