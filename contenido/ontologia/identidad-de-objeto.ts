import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'identidad-de-objeto',
  nombre: 'identidad de un objeto',
  ingles: 'object identity',
  variantes: ['identidad del objeto', 'identidad de objeto', 'identidad de los objetos'],
  necesidad:
    'Dos cuentas del banco tienen el mismo saldo y el mismo titular. Si se ingresa dinero en una, hay que saber en cuál.',
  definicion:
    'Lo que hace que un [[objeto]] sea ese y no otro, aunque los dos guarden lo mismo. No cambia mientras el objeto exista, cambie lo que cambie dentro.',
  frontera:
    'Que dos objetos sean iguales es otra pregunta, y la contesta quien escribe la clase. La identidad tampoco es la dirección, porque un recolector puede mover el objeto y sigue siendo el mismo.',
  falsosAmigos: [
    {
      palabra: 'función identidad',
      idioma: 'es',
      aclaracion: 'En matemáticas, la que devuelve lo mismo que recibe.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Dos objetos distintos que existen a la vez tienen direcciones distintas, y se comparan los punteros.',
      codigo: 'p == q',
    },
    cpp: { como: 'Se comparan las direcciones, como en C.', codigo: '&a == &b' },
    java: {
      como: '`==` entre dos referencias pregunta si llevan al mismo objeto. `equals` pregunta si dicen lo mismo.',
      codigo: 'a == b         // ¿es el mismo?\na.equals(b)    // ¿es igual?',
    },
    python: { como: '`is` pregunta por la identidad, y `==`, por el valor.', codigo: 'a is b' },
    rust: {
      como: '`==` compara valores. Para preguntar por el sitio hay que pedirlo.',
      codigo: 'std::ptr::eq(a, b)',
    },
    cuda: { como: 'Como en C++, y solo entre punteros a la misma memoria.' },
  },
  vecinos: [
    {
      termino: 'valor',
      vinculo: 'se-distingue-de',
      explicacion: 'Un 5 es igual a cualquier otro 5, y no hay manera de preguntar cuál de los dos es.',
    },
    {
      termino: 'boxing',
      vinculo: 'se-distingue-de',
      explicacion: 'Al meter un número en una caja aparece una identidad que el número no tenía.',
    },
  ],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§15.21.3, p. 701' },
    { recurso: '09-2026-jep-401-value-objects-preview', lugar: '«Motivation»' },
  ],
});
