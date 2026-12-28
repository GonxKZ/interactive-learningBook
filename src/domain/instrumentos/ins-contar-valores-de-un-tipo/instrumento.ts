import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { cuantos, valores } from './tipos.ts';

const total = ({ estado: { tipo } }: Final<Estado>): number => Number(cuantos(tipo));
/** Los que dicen que sí a los dos `bool`. */
const lasDosCosas = ({ estado: { tipo } }: Final<Estado>): number =>
  valores(tipo).filter((uno) => uno.startsWith('{true, true,')).length;
const NADAS = [2, 3, 4, 6] as const;
const DE_LOS_16 = [1, 2, 4, 8] as const;

export const mesaDeContar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-contar-valores-de-un-tipo',
    titulo: 'Contar los valores de un tipo',
    resumen:
      'Un tipo hecho de otros, y todos los valores que puede tener. Se cuenta de dentro afuera, y en cada paso se ven los valores uno a uno, en filas si se suman y en una rejilla si se multiplican.',
    representa: [
      'Que en una pareja se multiplica, en una variante se suma y un `optional` añade uno.',
      'Que una función queda decidida cuando se sabe qué da con cada entrada.',
      'Cada valor por separado, si no son demasiados.',
    ],
    omite: [
      'Los tipos con decimales, los textos y los punteros.',
      'La `variant` que se queda sin valor después de una excepción.',
      'Que dos funciones escritas de otra manera y que dan lo mismo son dos textos distintos. Aquí cuentan como una.',
    ],
    fuentes: [{ recurso: '08-book-2019-milewski-ctfp', lugar: 'cap. 6, §6.4' }],
  },
  motor,
  escenarios: [
    {
      id: 'dos-vacios',
      titulo: 'Un `optional` dentro de otro',
      invitacion:
        'En uno hay un `bool` que puede faltar. En el otro, eso mismo puede faltar también. Antes de contar, piensa en qué valores tiene cada uno.',
      configuracion: { texto: 'optional<optional<bool>>' },
      comparar: {
        rotulos: ['Uno dentro de otro', 'Uno solo'],
        configuracion: { texto: 'optional<bool>' },
      },
      horizonte: 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos valores tiene `optional<optional<bool>>`?',
        opciones: ['2', '3', '4', '6'],
        correcta: ([dentro]) => NADAS.findIndex((uno) => uno === total(dentro)),
        explicacion: ([dentro, solo]) =>
          `Son ${total(dentro)}, uno más que los ${total(solo)} de \`optional<bool>\`. No es lo mismo no llevar nada que llevar un \`optional\` vacío, y el tipo guarda la diferencia.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'los-que-sobran',
      titulo: 'Valores que no quieren decir nada',
      invitacion:
        'La misma conexión escrita de dos maneras. En la primera hay un `bool` para saber si está conectando y otro para saber si está conectada. Toca los valores y busca uno que no tenga sentido.',
      configuracion: { texto: 'tuple<bool, bool, optional<Fallo>>' },
      comparar: {
        rotulos: ['Con dos `bool`', 'Con una variante'],
        configuracion: { texto: 'variant<Parada, Conectando, Conectada, Fallo>' },
      },
      horizonte: 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuántos de los 16 está conectando y conectada a la vez?',
        opciones: ['En 1', 'En 2', 'En 4', 'En 8'],
        correcta: ([tupla]) => DE_LOS_16.findIndex((uno) => uno === lasDosCosas(tupla)),
        explicacion: ([tupla, variante]) =>
          `En ${lasDosCosas(tupla)}, uno por cada cosa que puede haber en el \`optional\`. En la rejilla son una columna entera. La variante guarda una sola situación cada vez, y ninguno de sus ${total(variante)} valores dice las dos.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'escribe-un-tipo',
      titulo: 'Escribe un tipo',
      invitacion:
        'Combina `bool`, `Palo`, `Fallo` y `monostate` con `pair`, `tuple`, `variant`, `optional` y `function`. Una función que recibe un `bool` y da un `Palo` se escribe `function<Palo(bool)>`.',
      configuracion: { texto: 'pair<variant<bool, optional<bool>>, Palo>' },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeContar);
