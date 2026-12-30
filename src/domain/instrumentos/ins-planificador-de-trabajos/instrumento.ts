import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelPlanificador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-planificador-de-trabajos',
    titulo: 'Quien espera ocupa una fibra',
    resumen: 'Unos hilos que cogen trabajos, y las fibras que hacen falta para que ninguno se quede dormido.',
    representa: [
      'El reparto del `trabajos.hpp` del capítulo: antes las fibras que ya pueden seguir, y después la cola, por orden.',
      'Lo que ocupa cada trabajo que espera, y lo que pasa cuando no queda ninguna fibra.',
      'El `esperar` de `bloquea.cpp`, que duerme al hilo entero.',
    ],
    omite: [
      'Lo que tarda cada trabajo. Aquí todos duran un turno, y los hilos van a la vez.',
      'Las otras dos colas, para lo que tiene más prisa y para lo que tiene menos.',
      'La pila y los registros que se guardan al cambiar de fibra.',
      'Esperar dando vueltas a que otro hilo suelte una fibra. Si no queda ninguna, el programa del capítulo se rinde, y aquí también.',
    ],
    fuentes: [
      { recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'p. 7' },
      { recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'págs. 12 a 17' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'seis-que-esperan',
      titulo: 'Seis hilos y seis trabajos que esperan',
      invitacion:
        'Dentro de cada fibra está el hilo que la tiene o, si está parada, cuántos le faltan. Quita una y mira en qué turno se para. Luego haz que quien espera duerma a su hilo, con seis que esperan y con cinco.',
      configuracion: { hilos: 6, fibras: 13, esperan: 6, hijos: 2, para: 'la-fibra', quienes: 'trabajos' },
      horizonte: 110,
      fotogramas: [0, 1, 2, 4, 7],
    },
    {
      id: 'cuantas-fibras',
      titulo: 'Un fotograma con 20 personajes',
      invitacion:
        'Cada personaje lanza 3 rayos y los espera. Cambia el número de fibras hasta que no se pare.',
      configuracion: { hilos: 8, fibras: 20, esperan: 20, hijos: 3, para: 'la-fibra', quienes: 'personajes' },
      horizonte: 110,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDelPlanificador);
