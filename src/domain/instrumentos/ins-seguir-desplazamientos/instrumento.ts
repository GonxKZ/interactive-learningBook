import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLosDesplazamientos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-seguir-desplazamientos',
    titulo: 'De una distancia a otra, hasta un campo',
    resumen: 'La partícula en FlatBuffers y en Cap’n Proto, leída sin deserializarla y lectura a lectura.',
    representa: [
      'Los bytes de los dos mensajes, los mismos y en el mismo orden que en el capítulo.',
      'Cada lectura de `lee_campo` y de `lee_puntero`, con lo que lleva a la siguiente.',
      'Qué se lee cuando el campo falta, y en qué momento se sabe.',
    ],
    omite: [
      'Las comprobaciones que hay que hacer si el mensaje viene de otro: aquí se fía de lo que lee.',
      'Los campos que no caben en la tabla, como un texto o una lista. Van en otra parte, con otra distancia.',
      'Los punteros de Cap’n Proto que llevan a otro segmento.',
    ],
    fuentes: [
      { recurso: '16_esp_2026_flatbuffers_internals', lugar: '«Tables»' },
      { recurso: '16_esp_2026_capnproto_encoding_spec', lugar: '«Structs»' },
      { recurso: '16_esp_2026_capnproto_encoding_spec', lugar: '«Default Values»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-particula',
      titulo: 'El camino hasta un campo',
      invitacion:
        'Cada paso es una lectura, y lo que sale de ella dice dónde es la siguiente. Prueba con la velocidad en y, que no está en el mensaje.',
      configuracion: { formato: 'flat', campo: 'edad', masa: 'sin' },
      horizonte: 8,
      fotogramas: [0, 1, 2, 3, 5],
    },
    {
      id: 'un-campo-nuevo',
      titulo: 'Un campo que quien escribió no conocía',
      invitacion: 'Los dos leen el mismo campo de la misma partícula. Cambia cuál, y cuenta las lecturas.',
      configuracion: { formato: 'flat', campo: 'masa', masa: 'sin' },
      comparar: {
        rotulos: ['FlatBuffers', 'Cap’n Proto'],
        configuracion: { formato: 'capn', campo: 'masa', masa: 'sin' },
      },
      horizonte: 8,
      fotogramas: [0, 2, 3],
    },
  ],
};

export default registrar(mesaDeLosDesplazamientos);
