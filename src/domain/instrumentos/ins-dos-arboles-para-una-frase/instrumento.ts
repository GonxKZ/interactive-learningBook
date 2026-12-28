import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { vale } from './cuentas.ts';
import { cuantosHay, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const distintos = ({ frase, hechos }: Estado): number =>
  new Set(hechos.map((arbol) => vale(frase, arbol) ?? 'nada')).size;

export const mesaDeDosArboles: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-dos-arboles-para-una-frase',
    titulo: 'Varios árboles para una cuenta',
    resumen:
      'Una cuenta sin paréntesis. Se elige qué operador va encima, después qué va encima de cada trozo, y al final sale un árbol que vale algo. Hay que encontrarlos todos.',
    representa: [
      'Los árboles que permite la regla `expresion = expresion, operador, expresion`, y lo que vale cada uno.',
      'Que con más operadores hay muchos más árboles.',
    ],
    omite: [
      'Los nodos de la gramática que no cambian nada, como el `operador` que hay encima de cada signo.',
      'Los paréntesis. La gramática los tiene, y con ellos cada frase tendría menos árboles.',
      'Lo que hace L con `/`. Aquí la división es exacta.',
    ],
    fuentes: [{ recurso: '06-2012-stanford-cs143-08-formal-grammars', lugar: 'pp. 3 y 4' }],
  },
  motor,
  escenarios: [
    {
      id: 'diez-menos-dos-por-cinco',
      titulo: 'Diez menos dos por cinco',
      invitacion:
        'Toca el operador que quieras que se haga el último. Cuando el árbol esté entero, busca otro.',
      configuracion: { frase: { numeros: [10, 2, 5], operadores: ['-', '*'] } },
      horizonte: 40,
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'un-operador-mas',
      titulo: 'Con un operador más',
      invitacion:
        'La misma cuenta con un 3 detrás. Escribe después la que quieras, con cuatro operadores como mucho.',
      configuracion: { frase: { numeros: [10, 2, 5, 3], operadores: ['-', '*', '-'] } },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: 'Con dos operadores hay dos árboles. ¿Cuántos habrá con tres?',
        opciones: ['Tres', 'Cinco', 'Seis'],
        correcta: ([{ estado }]) => [3, 5, 6].indexOf(cuantosHay(estado)),
        explicacion: ([{ estado }]) =>
          `Si va encima el primero, quedan dos operadores a su derecha, y eso son dos árboles. Con el último pasa lo mismo al otro lado, y con el de en medio solo hay uno. En total, ${String(cuantosHay(estado))}, y salen ${String(distintos(estado))} resultados distintos.`,
      },
      fotogramas: [0, 3, 7, 10, 14, 18],
    },
  ],
};

export default registrar(mesaDeDosArboles);
