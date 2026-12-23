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
      'En cada ciclo, el planificador de cada parte lanza una instrucción de un warp que la tenga lista. Si hay varios, la del bloque que entró antes. Una cuenta tarda 4 ciclos en poder usarse, un número leído de la memoria compartida tarda 24, y la memoria atiende a un warp cada 2. Las cuatro cosas se han medido en la tarjeta, cada una con su programa.',
      'Los once kernels se han compilado y medido en la RTX 4070 Laptop de la máquina del libro. Con más de un bloque, lo que tarda la mesa se aparta menos de un 2 % de lo que tarda la tarjeta en las teselas, y menos de un 9 % en las cadenas. Si los resultados no caben en los registros, menos de un 11 %.',
    ],
    omite: [
      'Los ciclos del bucle: contar las vueltas y saltar. Por eso la tarjeta se queda en 3,75 cuentas por ciclo donde aquí salen 4, y con un bloque solo la mesa se aparta hasta un 12 %.',
      'El orden es entre bloques. Dentro de uno, los warps avanzan a la par: con 20 en un solo bloque, los cinco de cada parte acaban casi juntos. Aquí cada bloque pone uno en cada parte, y no se ve.',
      'Entre todos tardan lo que en la tarjeta, pero en cinco de los once kernels cada bloque acaba a otra hora: los de cuatro y ocho cadenas, la tesela de 12 y las dos que no caben en los registros. En los de cadenas, porque la tarjeta alterna los warps a los que les sobran cuentas.',
      'Guardar un resultado fuera de los registros cuesta 4 ciclos si trabaja un SM solo, y unos 10 si guardan los 36 a la vez. La mesa usa 7,5, con los que esos kernels tardan lo mismo que en la tarjeta.',
      'La cola de la memoria no se puede ver desde un programa. Su longitud es la que mejor cuadra con las horas a las que acaban los bloques en la tarjeta.',
      'Aquí todos los datos están ya en la memoria compartida. Si vinieran de la memoria de la tarjeta tardarían cientos de ciclos, y harían falta más warps para no notarlo.',
      'Un bloque que entra en el sitio de otro empieza en el ciclo siguiente. En la tarjeta tarda algo más.',
    ],
    fuentes: [
      { recurso: '17-2010-volkov-lower-occupancy', lugar: 'pp. 3-4, 10, 25 y 51-67' },
      {
        recurso: '17-2016-volkov-latency-hiding-thesis',
        lugar: '§2.9 (p. 18): se elige entre los warps que están listos',
      },
      {
        recurso: '17-2026-nvidia-cuda-programming-guide-13-5',
        lugar: 'tablas 33 y 34, lo que cabe en un SM, y `__maxnreg__`: p. 539-540 y 635 del PDF',
      },
    ],
  },
  motor: motorDeOcupacion,
  escenarios: ESCENAS,
};

export default registrar(mesaDeOcupacion);
