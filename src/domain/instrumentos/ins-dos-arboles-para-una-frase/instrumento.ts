import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { elQueMasVale, escribirArbol, vale } from './cuentas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** El que más vale de los que han salido, escrito y con su resultado. */
function elMayor({ frase, hechos }: Estado): { readonly escrito: string; readonly total: string } {
  const arbol = elQueMasVale(frase, hechos);
  return arbol === null
    ? { escrito: '', total: '' }
    : { escrito: escribirArbol(frase, arbol), total: vale(frase, arbol) ?? '' };
}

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
        pregunta: '¿Cuál es el resultado más grande de los cinco árboles?',
        opciones: ['6', '16', '37'],
        correcta: ([{ estado }]) => ['6', '16', '37'].indexOf(elMayor(estado).total),
        explicacion: ([{ estado }]) => {
          const { escrito, total } = elMayor(estado);
          return `Es \`${escrito}\`, que vale ${total}. Resta antes de multiplicar, y deja el 3 para el final. Los otros cuatro dan resultados distintos, y ninguno llega a la mitad.`;
        },
      },
      fotogramas: [0, 3, 7, 10, 14, 18],
    },
  ],
};

export default registrar(mesaDeDosArboles);
