import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ajuste-de-this',
  nombre: 'ajuste de this',
  ingles: 'this adjustment',
  variantes: ['ajustar this', 'ajustes de this', 'this adjustment'],
  necesidad:
    'Quien llama a una función por la segunda base tiene la dirección de esa base, y la función espera la del objeto entero.',
  definicion:
    'Sumar o restar una distancia a la dirección de un objeto para pasar de una de sus bases a otra, o al objeto entero.',
  frontera:
    'Con la primera base la distancia suele ser cero, y no hay que hacer nada. Por eso los errores tardan en aparecer.',
  falsosAmigos: [
    {
      palabra: 'alineación',
      idioma: 'es',
      aclaracion:
        'Colocar un dato en una dirección que sea múltiplo de un número. Aquí se cambia un puntero, y el objeto no se mueve.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'thunk-de-ajuste',
      vinculo: 'se-implementa-con',
      explicacion: 'El código que lo hace al entrar por una función virtual.',
    },
    {
      termino: 'herencia-multiple',
      vinculo: 'presupone',
      explicacion: 'Es la que pone dos bases en sitios distintos.',
    },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.5.2' },
    { recurso: '07-spec-2006-iso-tr18015', lugar: '§5.3.5, p. 28' },
  ],
});
