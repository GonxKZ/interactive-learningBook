/** Mesa de la ocupación: cuántos warps caben en un SM, cuántos hacen falta y qué se hace con los registros. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeOcupacion } from './motor.ts';
import type { AccionDeOcupacion, ConfiguracionDeOcupacion, EstadoDeOcupacion } from './motor.ts';
import type { SucesoDeOcupacion } from './textos.ts';

export const mesaDeOcupacion: Mesa<
  ConfiguracionDeOcupacion,
  EstadoDeOcupacion,
  AccionDeOcupacion,
  SucesoDeOcupacion
> = {
  ficha: {
    id: 'lab12/ocupacion',
    titulo: 'Cuántos caben y cuántos hacen falta',
    resumen:
      'Un SM reparte sus registros entre los warps que entran. Cuantos más gasta cada uno, menos caben, y a veces va más deprisa.',
    representa: [
      'El reparto de los registros es el de una GPU Ada: 65 536 en cada SM, en cuatro partes que no se prestan nada, y a cada hilo se le dan de ocho en ocho. Los bloques que caben son los que dice CUDA para 24 cantidades de registros y 84 combinaciones de hilos y memoria compartida.',
      'En cada ciclo, el planificador de cada parte lanza una instrucción del warp más antiguo que la tenga lista. Una cuenta tarda 4 ciclos en poder usarse, un número leído de la memoria compartida tarda 29, y la memoria atiende a un warp cada 2.',
      'Los once kernels se han compilado y medido en la RTX 4070 Laptop de la máquina del libro. Con más de un bloque, lo que tarda la mesa se aparta menos de un 9 % de lo que tarda la tarjeta. Si los resultados van y vienen de la memoria, menos de un 13 %.',
    ],
    omite: [
      'Los ciclos del bucle: contar las vueltas y saltar. Por eso la tarjeta se queda en 3,75 cuentas por ciclo donde aquí salen 4, y con un bloque solo puede tardar hasta un 16 % más o menos que la mesa.',
      'Cuando a dos warps les sobran cuentas para llenar una parte, la tarjeta los va alternando y aquí pasa siempre el más antiguo. Los bloques acaban en otro orden, y entre todos tardan lo mismo.',
      'La cola de la memoria no se puede ver desde un programa. Su longitud es la que hace que cada bloque acabe a la hora a la que acaba en la tarjeta.',
      'Aquí todos los datos están ya en la memoria compartida. Si vinieran de la memoria de la tarjeta tardarían cientos de ciclos, y harían falta más warps para no notarlo.',
      'Un bloque que entra en el sitio de otro empieza en el ciclo siguiente. En la tarjeta tarda algo más.',
    ],
    fuentes: [
      { recurso: '17-2010-volkov-lower-occupancy', lugar: 'pp. 3-4, 10, 25 y 51-67' },
      {
        recurso: '17-2016-volkov-latency-hiding-thesis',
        lugar: '§2.9 (p. 18) y §7.6 (p. 108), el orden por antigüedad',
      },
      { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: 'p. 617, `__maxnreg__`' },
    ],
  },
  motor: motorDeOcupacion,
  escenarios: ESCENAS,
};

export default registrar(mesaDeOcupacion);
