import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { PASOS, enHexadecimal, errorDe, resultadoDe } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { conSigno, numero } from './piezas.ts';

const LA_LISTA = 24;
const errorFinal = (estado: Estado): number => Math.abs(errorDe(estado));

export const mesaDeLaMismaSuma: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-la-misma-suma-en-cada-orden',
    titulo: 'La misma suma, en cada orden',
    resumen:
      'Tu navegador suma la lista del capítulo, los dieciséis millones de números, en el orden que elijas. Mira cómo crece el error por el camino y compara los bits del final con los del programa.',
    representa: [
      'Los mismos números que suman los programas del capítulo, sacados del mismo generador.',
      'El redondeo de cada suma al `float` más cercano, que en todas estas máquinas es el mismo.',
    ],
    omite: [
      'El tiempo. Aquí se suma de uno en uno, y lo que en una máquina se hace a la vez se hace por turnos.',
      'El azar de los hilos. Los ocho trozos se juntan siempre del primero al último.',
    ],
    fuentes: [
      { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§5.3' },
      { recurso: 'goldberg-1991-floating-point', lugar: 'p. 183' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'en-orden-y-por-parejas',
      titulo: 'En orden y por parejas',
      invitacion:
        'La lista es la misma en los dos lados. A la izquierda se suma como en el bucle de C, y a la derecha, de dos en dos.',
      configuracion: { manera: 'en-orden', potencia: LA_LISTA },
      comparar: {
        rotulos: ['En orden', 'Por parejas'],
        configuracion: { manera: 'parejas', potencia: LA_LISTA },
      },
      horizonte: PASOS,
      fotogramas: [0, 8, 16, PASOS],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuándo aparece casi todo el error del bucle, que acaba siendo de 1223?',
        opciones: [
          'Poco a poco, lo mismo en cada tramo de la lista',
          'Al principio, cuando el total es pequeño',
          'En la segunda mitad, cuando el total es grande',
        ],
        correcta: ([{ estado }]) => {
          const mitad = estado.historia[PASOS / 2]?.error ?? 0;
          const parte = Math.abs(mitad) / errorFinal(estado);
          return parte < 0.25 ? 2 : parte < 0.75 ? 0 : 1;
        },
        explicacion: ([{ estado: fila }, { estado: parejas }]) =>
          `A mitad de la lista el error es de ${conSigno(fila.historia[PASOS / 2]?.error ?? 0)}, y al final, de ${conSigno(errorDe(fila))}. Cuando el total pasa de cuatro millones, los \`float\` van de medio en medio, y de cada número entra 0, 0,5 o 1. Por parejas se acaba en ${conSigno(errorDe(parejas))}.`,
      },
    },
    {
      id: 'carriles-y-trozos',
      titulo: 'Dieciséis carriles y ocho trozos',
      invitacion:
        'Dos maneras de repartir la lista. En la primera cada total recibe un número de cada dieciséis. En la segunda, un trozo seguido.',
      configuracion: { manera: 'carriles', potencia: LA_LISTA },
      comparar: {
        rotulos: ['16 carriles', '8 trozos'],
        configuracion: { manera: 'trozos', potencia: LA_LISTA },
      },
      horizonte: PASOS,
      fotogramas: [0, 8, 16, PASOS],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Saldrán los mismos bits en las dos?',
        opciones: ['Sí, porque los números son los mismos', 'No, porque los paréntesis son otros'],
        correcta: ([{ estado: uno }, { estado: otro }]) => (resultadoDe(uno) === resultadoDe(otro) ? 0 : 1),
        explicacion: ([{ estado: uno }, { estado: otro }]) =>
          `Salen ${numero(resultadoDe(uno))} y ${numero(resultadoDe(otro))}. En bits, ${enHexadecimal(resultadoDe(uno))} y ${enHexadecimal(resultadoDe(otro))}. Las dos se acercan mucho más que el bucle, y ninguna acierta.`,
      },
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: 'Elige en qué orden se suma y vuelve a empezar cuando quieras.',
      configuracion: { manera: 'en-orden', potencia: LA_LISTA },
      horizonte: PASOS,
      fotogramas: [0, PASOS],
    },
  ],
};

export default registrar(mesaDeLaMismaSuma);
