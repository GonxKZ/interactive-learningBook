import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelVarint: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-codificar-varint',
    titulo: 'Un entero en los bytes que necesita',
    resumen: 'Un número cortado en trozos de siete bits, el aviso que lleva cada byte y el camino de vuelta.',
    representa: [
      'Los bytes de un varint de Protobuf, los mismos y en el mismo orden.',
      'Los tres tipos que escriben enteros así: sin signo, `int32` y `sint32`.',
      'Lo que hay que mirar para saber dónde acaba el número.',
    ],
    omite: [
      'La etiqueta que va delante de cada valor, con el número del campo. Es otro varint.',
      'Que un lector de verdad mira varios bytes a la vez para ir más deprisa.',
      'Los `sint64` y los `int64`, que hacen lo mismo con números más largos.',
    ],
    fuentes: [
      { recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Base 128 Varints»' },
      { recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Signed Integers»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-edad',
      titulo: 'La edad de la partícula',
      invitacion:
        'Los siete bits de abajo se van en el primer byte, y así hasta que no queda nada. Luego se leen. Escribe otro número y mira cuántos bytes pide.',
      configuracion: { numero: '300', como: 'uint64' },
      horizonte: 20,
      fotogramas: [0, 1, 2, 4],
    },
    {
      id: 'menos-dos',
      titulo: 'Un −2, de las dos maneras',
      invitacion:
        'Como `int32` se alarga a 64 bits. Como `sint32` se cambia antes por un 3. Prueba con otros números, también positivos.',
      configuracion: { numero: '-2', como: 'int32' },
      comparar: { rotulos: ['int32', 'sint32'], configuracion: { numero: '-2', como: 'sint32' } },
      horizonte: 20,
      fotogramas: [0, 1, 2],
    },
  ],
};

export default registrar(mesaDelVarint);
