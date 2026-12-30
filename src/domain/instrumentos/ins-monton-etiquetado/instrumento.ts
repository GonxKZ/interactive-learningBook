import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelMonton: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-monton-etiquetado',
    titulo: 'Un montón que se vacía por etiquetas',
    resumen: 'Bloques de 2 MiB con el número de su fotograma, y seis hilos que los piden.',
    representa: [
      'El `monton.hpp` del capítulo: se da el primer bloque libre, y se libera una etiqueta entera.',
      'Los seis hilos y los seis fotogramas del ejemplo, con los mismos bloques y el mismo número de veces el cerrojo.',
      'Lo que pasa si alguien se equivoca de etiqueta, hasta que la GPU dibuja con datos de otro fotograma.',
    ],
    omite: [
      'Lo que pide cada hilo dentro de su bloque, que no pasa por el montón.',
      'Las etiquetas de cada uso. Aquí un fotograma tiene una sola, y en Naughty Dog tenía varias.',
      'Que a cada hilo se le acaba el bloque en un momento distinto.',
    ],
    fuentes: [{ recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'p. 77' }],
  },
  motor,
  escenarios: [
    {
      id: 'tres-en-vuelo',
      titulo: 'Seis fotogramas, tres en vuelo',
      invitacion:
        'El número de cada bloque es su etiqueta. Mira cuándo deja de crecer lo ocupado, y luego haz que un hilo se equivoque de etiqueta.',
      configuracion: { enVuelo: 3, despiste: false },
      horizonte: 20,
      fotogramas: [0, 1, 3, 5, 6, 7],
    },
  ],
};

export default registrar(mesaDelMonton);
