import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelAnillo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-anillo-compartido',
    titulo: 'El anillo entre el programa y el núcleo',
    resumen:
      'Ocho huecos, dos contadores que solo suben y tres escrituras que se pueden ver en otro orden si nada lo impide.',
    representa: [
      'El anillo de envío de `io_uring`: quién mueve cada contador, la resta y la máscara.',
      'Los contadores de 32 bits, que pasan de 4 294 967 295 a 0.',
      'Que sin `memory_order_release` la escritura de la cola se puede ver antes que la entrada.',
    ],
    omite: [
      'El array de índices que hay entre el anillo y las entradas.',
      'El anillo de terminación, que es igual con los papeles cambiados.',
      'Los demás campos de una entrada, que mide 64 bytes. Aquí tiene dos.',
      'Que el núcleo tampoco puede adelantar su lectura. Aquí la hace siempre bien.',
    ],
    fuentes: [
      { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§4.2, págs. 5 y 6' },
      { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§6.0, págs. 10 y 11' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'sin-barrera',
      titulo: 'Un anillo, y dos que no se esperan',
      invitacion:
        'Elige tú quién da el paso siguiente. El programa hace tres escrituras por petición, y la última es la de la cola. Quita la barrera y deja que se vea antes.',
      configuracion: { empiezan: 0, barrera: true },
      horizonte: 24,
      fotogramas: [0, 2, 3, 9, 12],
    },
  ],
};

export default registrar(mesaDelAnillo);
