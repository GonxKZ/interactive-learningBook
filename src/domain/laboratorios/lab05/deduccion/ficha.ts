import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab05/deduccion',
  titulo: 'Qué va en el hueco de una plantilla',
  resumen:
    'Apoya el parámetro de una plantilla sobre el tipo de su argumento, capa a capa, y mira qué queda en cada hueco. Sirve para funciones, para `auto` y para clases sin sus `<…>`, y señala qué parte de un `requires` no se cumple.',
  representa: [
    'La deducción de una llamada: qué se le quita al parámetro y al argumento, cómo se comparan, qué dice cada pareja de cada hueco y qué pasa si dos no coinciden.',
    'Las referencias de reenvío, los arrays y las funciones que llegan como punteros, los paquetes, los números en los huecos y los sitios de los que no se deduce nada.',
    '`auto`, con todo lo que se le puede poner alrededor, y `decltype(auto)`, que no usa ningún patrón.',
    'Los conceptos y los `requires`, abiertos hasta la condición que falla.',
    'Los argumentos de una plantilla de clase, sacados de sus constructores y de sus guías de deducción, y cuál gana.',
    'Si la función elegida se puede usar: puede estar borrada, ser privada o recibir por valor algo que no se copia.',
    'Cuál de varias plantillas se queda con la llamada. Los tipos y los rechazos coinciden con GCC 15 y Clang 21 en las parejas al azar con las que se comparan.',
  ],
  omite: [
    'Las especializaciones de una plantilla y las plantillas que reciben otra plantilla.',
    'La herencia: un `Base<T>` también se deduce a partir de una clase que hereda de él, y ahí la mesa dice que no lo sabe.',
    'Los métodos de una clase de la biblioteca, de una plantilla o de una clase que hereda de otra.',
    'Los argumentos que una plantilla de clase pone por omisión: `std::vector<T, A>` sobre un `std::vector<int>`.',
    'Si se puede copiar un objeto que sale de una plantilla con copia propia, o que lleva otros objetos dentro.',
    'De la biblioteca se conocen los conceptos y los rasgos más corrientes. Si hace falta otro, la mesa dice que no lo sabe.',
    'Dos plantillas iguales que solo se distinguen en lo que exigen: la mesa no compara sus condiciones.',
    'Los huecos que no se llenan con un tipo ni con un entero corriente, como `bool B` en `noexcept(B)`, `auto N` o `T N`.',
    'Una clase que se rellena dato a dato y lleva dentro un array u otra clase, si hay que repartir los valores entre ellos.',
    'Más de una variable en la línea con `decltype(auto)` o con una plantilla de clase.',
    'Una función con varias versiones como argumento. El compilador prueba con cada una, y la mesa no lo hace.',
    'Lo que hay dentro del cuerpo de la función. Que una plantilla se deduzca bien no quiere decir que su cuerpo compile.',
  ],
  matices: [
    {
      id: 'habla',
      verbo: 'describe',
      directa: 'habla de',
      inversa: 'sale en',
      queSignifica: 'El parámetro de la pareja nombra el hueco, así que puede decir qué va en él.',
    },
    {
      id: 'dice',
      verbo: 'describe',
      directa: 'dice lo que va en',
      inversa: 'se llena con lo que dice',
      queSignifica: 'Al apoyar esta capa del patrón, lo que queda debajo es lo que va en el hueco.',
    },
  ],
  fuentes: [
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '[temp.deduct], [dcl.type.auto.deduct], [over.match.class.deduct], [temp.constr] y [dcl.ref]',
    },
  ],
};
