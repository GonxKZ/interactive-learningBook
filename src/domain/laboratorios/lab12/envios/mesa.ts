/**
 * Mesa de los envíos: qué se puede solapar cuando hay que llevar datos a la GPU, calcular con ellos y
 * traerlos de vuelta, y qué lo impide.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESCENAS } from './escenas.ts';
import { MEDIDAS } from './medidas.ts';
import { motorDeEnvios } from './motor.ts';
import type { AccionDeEnvios, SucesoDeLaMesa } from './motor.ts';
import type { Plan } from './programa.ts';
import type { EstadoDeEnvios } from './simulacion.ts';

export const mesaDeEnvios: Mesa<Plan, EstadoDeEnvios, AccionDeEnvios, SucesoDeLaMesa> = {
  ficha: {
    id: 'lab12/envios',
    titulo: 'Ir, calcular y volver',
    resumen:
      'Un programa sube datos a la GPU, los calcula y los baja, en uno o en muchos trozos, por uno o por varios streams.',
    representa: [
      'La GPU tiene un motor que sube copias, otro que las baja y los SM, que calculan. Cada uno hace una cosa a la vez, y los tres pueden trabajar al mismo tiempo.',
      'Dentro de un stream cada orden espera a la anterior. Entre dos streams no hay ningún orden.',
      'Con memoria paginable, el procesador pasa los datos de MiB en MiB por dos búferes fijados del controlador, y la llamada no vuelve hasta que acaba.',
      'Cada duración está medida en la RTX 4070 Laptop de la máquina del libro con CUDA 13.4: las copias según su tamaño, los kernels, las llamadas y lo que se tarda en pasar de un motor a otro.',
    ],
    omite: [
      'Los dos kernels de la mesa llenan la GPU, así que se hacen de uno en uno. Dos kernels pequeños de streams distintos sí pueden ir a la vez.',
      'Ni el tamaño ni el número de los búferes del controlador están documentados: se han deducido de lo que tarda en volver la llamada, y pueden cambiar con otra versión.',
      'El reloj de la GPU sube y baja con la carga y la temperatura. Los kernels de la mesa tardan lo que tardarían a 2400 MHz.',
      'Fijar memoria también cuesta tiempo, y la memoria fijada no se puede llevar al disco si falta sitio. Aquí ya está fijada al empezar.',
    ],
    fuentes: [
      {
        recurso: '17-2012-harris-overlap-data-transfers',
        lugar: '«Overlapping Kernel Execution and Data Transfers»',
      },
      { recurso: '17-2012-harris-optimize-data-transfers', lugar: '«Pinned Host Memory»' },
      {
        recurso: '17-2026-nvidia-cuda-runtime-api-13-5',
        lugar: 'cap. 2, «API Synchronization behavior», p. 9 del PDF',
      },
      { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.3, p. 144 del PDF' },
    ],
  },
  motor: motorDeEnvios(MEDIDAS),
  escenarios: ESCENAS,
};

export default registrar(mesaDeEnvios);
