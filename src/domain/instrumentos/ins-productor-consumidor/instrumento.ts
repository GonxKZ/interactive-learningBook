import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { cuantos } from './palabras.ts';
import type { Hilo } from './reparto.ts';

const pide = (hilo: Hilo, bloques = 4): Accion => ({ tipo: 'pedir', hilo, cuantos: bloques });
const liberaTodo = (hilo: Hilo): Accion => ({ tipo: 'liberar-todos', hilo });

const RONDAS = 6;
const UNO_PIDE_Y_OTRO_LIBERA: readonly Accion[] = Array.from({ length: RONDAS }, () => [
  pide(1),
  liberaTodo(2),
]).flat();

const DOS_FASES: readonly Accion[] = [pide(1), pide(1), pide(1), liberaTodo(1), pide(2), pide(2), pide(2)];

export const mesaDelProductor: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-productor-consumidor',
    titulo: 'A quién vuelve un bloque liberado',
    resumen:
      'Dos hilos piden y liberan bloques iguales, con trozos de cuatro bloques y tres maneras de repartir lo que se libera.',
    representa: [
      'Si cada hilo se queda lo que libera, los bloques que cruzan de un hilo a otro no vuelven, y quien pide necesita un trozo nuevo cada vez.',
      'Con un buzón por hilo, el dueño recoge de una vez todo lo que le han devuelto cuando se queda sin bloques, como en el programa del capítulo y en mimalloc.',
      'Hoard devuelve cada bloque a su trozo y manda al montón global el trozo más vacío cuando un montón tiene demasiado sin usar.',
    ],
    omite: [
      'Los hilos van por turnos. En un programa trabajan a la vez, y Hoard cierra un cerrojo por montón que aquí no se ve.',
      'Todos los bloques miden lo mismo. Un asignador lleva estas cuentas por separado para cada tamaño.',
      'Hoard espera aquí a tener más de un trozo sin usar. En el artículo son cuatro superbloques de 8 KiB.',
      'Ningún trozo vuelve al sistema operativo, para que se pueda contar cuántos se han pedido.',
    ],
    fuentes: [
      { recurso: '04-paper-2000-berger-hoard-2000', lugar: '§2.2 y §3' },
      { recurso: '04-paper-2019-leijen-mimalloc-2019', lugar: '§2' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'uno-pide-y-otro-libera',
      titulo: 'Uno pide y otro libera',
      invitacion:
        'El hilo 1 pide cuatro bloques y el 2 los libera, seis veces. Mira en qué lista acaban y cuántos trozos hay en cada historia.',
      configuracion: { reparto: 'se-lo-queda', guion: UNO_PIDE_Y_OTRO_LIBERA },
      comparar: {
        rotulos: ['Se los queda el que libera', 'Vuelven a quien los pidió'],
        configuracion: { reparto: 'a-su-dueno', guion: UNO_PIDE_Y_OTRO_LIBERA },
      },
      horizonte: UNO_PIDE_Y_OTRO_LIBERA.length,
      fotogramas: [0, 1, 2, 3, 12],
    },
    {
      id: 'dos-fases',
      titulo: 'Primero trabaja uno y después el otro',
      invitacion:
        'El hilo 1 pide doce bloques y los libera todos. Después el 2 pide otros doce. Sigue los trozos que cambian de montón.',
      configuracion: { reparto: 'hoard', guion: DOS_FASES },
      comparar: {
        rotulos: ['Con Hoard', 'Cada hilo guarda los suyos'],
        configuracion: { reparto: 'a-su-dueno', guion: DOS_FASES },
      },
      horizonte: DOS_FASES.length,
      fotogramas: [0, 3, 4, 7],
      prediccion: {
        pregunta:
          '¿Cuántos trozos ha pedido Hoard al sistema para acabar con doce bloques en uso, que caben en tres?',
        opciones: ['Tres, los mismos de la primera fase', 'Cuatro', 'Seis, tres para cada hilo'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 3: 0, 4: 1 })[estado.trozos.length] ?? 2,
        explicacion: ([{ estado }]) =>
          `Ha pedido ${cuantos(estado.trozos.length, 'trozo')}. El montón del hilo 1 manda al global lo que le sobra, menos el trozo que se le deja de margen. El hilo 2 aprovecha los otros dos y pide uno más.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Pide y libera como quieras',
      invitacion:
        'Elige qué hilo pide, qué hilo libera y cómo se reparte. Con Hoard, fíjate en cuándo se va un trozo.',
      configuracion: { reparto: 'hoard', guion: [pide(1), pide(2), pide(1), liberaTodo(2)] },
      horizonte: 24,
      fotogramas: [0, 2, 4],
    },
  ],
};

export default registrar(mesaDelProductor);
