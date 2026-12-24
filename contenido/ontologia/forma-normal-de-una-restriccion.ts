import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'forma-normal-de-una-restriccion',
  nombre: 'forma normal de una restricción',
  ingles: 'normal form',
  variantes: ['formas normales de las restricciones', 'normalización de restricciones'],
  necesidad:
    'Una misma condición se puede escribir con muchos nombres distintos, y para comparar dos hay que ponerlas en la misma forma.',
  definicion:
    'Lo que queda de una [[restriccion|restricción]] al cambiar cada concepto por su definición. Son [[restriccion-atomica|átomos]] unidos por conjunciones y disyunciones.',
  frontera:
    'No se simplifica nada. Si una condición sale dos veces, aparece dos veces, y si dos se contradicen, se quedan las dos.',
  falsosAmigos: [
    {
      palabra: 'forma normal',
      idioma: 'es',
      aclaracion: 'En las bases de datos es una manera de repartir los datos en tablas. No tienen relación.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'La calcula el compilador, y no se ve.', codigo: 'is_integral_v<T> ∧ is_signed_v<T>' },
    java: { noExiste: 'No le hace falta.' },
    python: { noExiste: 'No hay restricciones.' },
    rust: { noExiste: 'No le hace falta, porque no hay varias funciones entre las que elegir.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'restriccion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es otra manera de escribirla, la que usa el compilador.',
    },
    { termino: 'concepto', vinculo: 'presupone', explicacion: 'Es lo que se cambia por su definición.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.4' }],
});
