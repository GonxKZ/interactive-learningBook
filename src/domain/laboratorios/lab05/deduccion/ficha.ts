import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab05/deduccion',
  titulo: 'Qué va en el hueco de una plantilla',
  resumen:
    'Apoya el parámetro de una plantilla sobre el tipo de su argumento, capa a capa, y mira qué queda en cada hueco. Sirve para funciones, para `auto` y para clases sin sus `<…>`, y señala qué parte de un `requires` no se cumple.',
  representa: [
    'La deducción de una llamada: qué se le quita al parámetro y al argumento, cómo se comparan, qué dice cada pareja de cada hueco y qué pasa si dos no coinciden.',
    'Las referencias de reenvío, los arrays y las funciones que llegan como punteros, los paquetes, los números en los huecos y los sitios de los que no se deduce nada.',
    '`auto`, con todo lo que se le puede poner alrededor, y `decltype(auto)`, que no usa ningún molde.',
    'Los conceptos y los `requires`, abiertos hasta la condición que falla.',
    'Los argumentos de una plantilla de clase, sacados de sus constructores y de sus guías de deducción, y cuál gana.',
    'Cuál de varias plantillas se queda con la llamada. Los tipos y los rechazos coinciden con GCC 15 y Clang 21 en las parejas al azar con las que se comparan.',
  ],
  omite: [
    'Las especializaciones de una plantilla y las plantillas que reciben otra plantilla.',
    'La herencia: un `Base<T>` también se deduce a partir de una clase que hereda de él, y aquí se dice que no encaja.',
    'De la biblioteca se conocen los conceptos y los rasgos más corrientes. Si hace falta otro, la mesa dice que no lo sabe.',
    'Una función con varias versiones como argumento. El compilador prueba con cada una, y la mesa no lo hace.',
    'Lo que hay dentro del cuerpo de la función. Que una plantilla se deduzca bien no quiere decir que su cuerpo compile.',
  ],
  matices: [
    {
      id: 'dice',
      verbo: 'describe',
      directa: 'dice lo que va en',
      inversa: 'se llena con lo que dice',
      queSignifica: 'Al apoyar esta capa del molde, lo que queda debajo es lo que va en el hueco.',
    },
  ],
  fuentes: [
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '[temp.deduct], [dcl.type.auto.deduct], [over.match.class.deduct], [temp.constr] y [dcl.ref]',
    },
  ],
};
