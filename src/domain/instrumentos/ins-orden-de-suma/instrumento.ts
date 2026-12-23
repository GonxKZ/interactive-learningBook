import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { alturaDe, decimal, sumaExactaDe, valorDe } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Cuatro maneras de sumar estos siete números dan cuatro resultados. */
const SIETE = '99,6; 61,5; 100; 0,3; 0,45; 0,45; 0,4';
const UNO_GRANDE = '100; 0,4; 0,4; 0,4; 0,4; 0,4';
const OCHO = '1,11; 2,22; 3,33; 4,44; 5,55; 6,66; 7,77; 8,88';

const raizDe = ({ raices }: Estado): string => raices[0] ?? '';
const resultadoDe = ({ estado }: Final<Estado>): string => decimal(valorDe(estado, raizDe(estado)));
const exactoDe = ({ estado }: Final<Estado>): string => decimal(sumaExactaDe(estado, raizDe(estado)));
const alturaFinal = ({ estado }: Final<Estado>): number => alturaDe(estado, raizDe(estado));

export const mesaDelOrden: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-orden-de-suma',
    titulo: 'El orden de una suma',
    resumen:
      'Suma la misma lista en varios órdenes y mira cómo cambian el resultado, el error y la cota con la forma del árbol.',
    representa: [
      'El redondeo al más cercano después de cada suma, con los empates a la cifra par, en una máquina que guarda de dos a siete cifras decimales.',
      'La cota γ · Σ|x| del error, con las sumas por las que pasa el número más hondo del árbol.',
    ],
    omite: [
      'La base dos. Un `float` tiene 24 cifras binarias, y con decimales se puede seguir la cuenta a mano. Las reglas son las mismas.',
      'Los límites del exponente. Aquí ninguna suma se desborda.',
      'El tiempo. En un procesador, un árbol más llano permite además hacer varias sumas a la vez.',
    ],
    fuentes: [
      { recurso: 'goldberg-1991-floating-point', lugar: 'p. 183 y p. 238' },
      { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§2.2' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-ordenes',
      titulo: 'Siete números, cuatro resultados',
      invitacion:
        'La máquina guarda tres cifras. Suma la lista entera, cambia de orden y vuelve a sumarla. También puedes juntar tú los números que quieras.',
      configuracion: { numeros: SIETE, manera: 'adelante', cifras: 3 },
      horizonte: 6,
      fotogramas: [0, 3, 6],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué dará la máquina si suma del primero al último, cuando la suma exacta es 262,7?',
        opciones: ['263, que es el número de tres cifras más cercano', '262', '261'],
        correcta: ([final]) => ['263', '262', '261'].indexOf(resultadoDe(final)),
        explicacion: ([final]) =>
          `Da ${resultadoDe(final)}. Cuando llegan los cuatro pequeños, el total ya pasa de 100 y sus decimales no caben. Se pierden uno a uno, aunque entre todos sumaban más de 1.`,
      },
    },
    {
      id: 'el-grande-primero',
      titulo: 'Cinco pequeños y uno grande',
      invitacion:
        'Son los mismos seis números. A la izquierda se empieza por el grande y a la derecha se acaba con él.',
      configuracion: { numeros: UNO_GRANDE, manera: 'adelante', cifras: 3 },
      comparar: {
        rotulos: ['El grande, primero', 'El grande, al final'],
        configuracion: { numeros: UNO_GRANDE, manera: 'atras', cifras: 3 },
      },
      horizonte: 5,
      fotogramas: [0, 3, 5],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto sale en cada una?',
        opciones: ['102 en las dos', '100 en las dos', '100 en la primera y 102 en la segunda'],
        correcta: ([uno, otro]) =>
          resultadoDe(uno) !== resultadoDe(otro) ? 2 : resultadoDe(uno) === '100' ? 1 : 0,
        explicacion: ([uno, otro]) =>
          `Salen ${resultadoDe(uno)} y ${resultadoDe(otro)}, y la exacta es ${exactoDe(uno)}. Junto al 100, cada 0,4 se pierde entero. Si se juntan antes entre ellos llegan a 2, que sí se nota.`,
      },
    },
    {
      id: 'arbol-llano',
      titulo: 'Un árbol más llano',
      invitacion:
        'Los mismos ocho números en fila y por parejas. Compara la altura de los dos árboles y las dos cotas.',
      configuracion: { numeros: OCHO, manera: 'adelante', cifras: 3 },
      comparar: {
        rotulos: ['En fila', 'Por parejas'],
        configuracion: { numeros: OCHO, manera: 'parejas', cifras: 3 },
      },
      horizonte: 7,
      fotogramas: [0, 4, 7],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Por cuántas sumas pasa el primer número por parejas, si en fila pasa por siete?',
        opciones: ['Por siete', 'Por cuatro', 'Por tres'],
        correcta: ([, parejas]) => [7, 4, 3].indexOf(alturaFinal(parejas)),
        explicacion: ([fila, parejas]) =>
          `Por ${String(alturaFinal(parejas))}, las veces que se puede partir ocho por dos. En las dos se hacen siete sumas, pero en la fila el primer número está en las ${String(alturaFinal(fila))}. La cota baja en la misma proporción.`,
      },
    },
    {
      id: 'cinco-numeros',
      titulo: 'Busca una lista',
      invitacion:
        'Escribe cinco números que sumados del primero al último den 0 y del último al primero den 1.',
      configuracion: { numeros: '1; 2; 3; 4; 5', manera: 'adelante', cifras: 3 },
      horizonte: 4,
      fotogramas: [0, 4],
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: 'Escribe la lista que quieras, cambia las cifras de la máquina y junta los números a mano.',
      configuracion: { numeros: '4,17; 8,26; 0,385; 9,94', manera: 'adelante', cifras: 3 },
      horizonte: 15,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDelOrden);
