/** Doce funciones y un analizador que el lector ajusta. Una escena, en la que se elige cómo decide. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { BATERIA } from './bateria.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor } from './motor.ts';

export const mesaDelAnalizador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-analizador-por-exceso-o-por-defecto',
    titulo: 'Doce funciones y un analizador',
    resumen: 'Ocho maneras de decidir si una función usa una variable sin valor, y los errores de cada una.',
    representa: [
      'El analizador recorre los caminos del dibujo de cada función, como hacen los avisos de un compilador.',
      'Qué funciones fallan no se da por sabido. Se ejecutan todas con todas las entradas que admiten.',
    ],
    omite: [
      'Las funciones tienen una sola variable y ningún bucle. Con bucles los caminos no se acaban, y el analizador tendría que rendirse en algún punto.',
      'Un analizador de verdad mezcla varias de estas costumbres y cambia de una a otra según lo que encuentra.',
    ],
    fuentes: [
      {
        recurso: '06-2026-gcc-using-gnu-compiler-collection',
        lugar: '§3.9, `-Wmaybe-uninitialized`, pp. 130 y 131',
      },
      { recurso: 'erickson-2018-undecidable', lugar: '§7.11, pp. 11 y 12' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'elige-la-politica',
      titulo: 'Doce funciones y un analizador',
      invitacion:
        'Elige cómo decide y deja que lea las doce. Después prueba a quitarle errores de una clase y mira qué pasa con los de la otra.',
      configuracion: { politica: 'todos-los-caminos' },
      horizonte: BATERIA.length,
      fotogramas: [0, BATERIA.length],
    },
  ],
};

export default registrar(mesaDelAnalizador);
