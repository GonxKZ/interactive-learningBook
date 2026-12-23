import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'concepto',
  nombre: 'concepto',
  ingles: 'concept',
  variantes: ['conceptos'],
  necesidad:
    'Una plantilla le pide cosas a su tipo sin decirlo, y quien se equivoca lo descubre leyendo por dentro una función que no ha escrito.',
  definicion:
    'Una condición sobre uno o más tipos a la que se le pone un nombre. Se comprueba al compilar y vale `true` o `false`.',
  frontera:
    'Mira si unas operaciones se pueden escribir, y no lo que hacen. Una resta que sume también vale.',
  falsosAmigos: [
    {
      palabra: 'concepto',
      idioma: 'es',
      aclaracion:
        'En la calle es una idea. Aquí es una condición que el compilador sabe comprobar, y debería corresponder a una idea.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas a las que poner condiciones.' },
    cpp: {
      como: 'Desde C++20, con `concept`.',
      codigo: 'template <typename T>\nconcept Sumable = requires(T a) { a + a; };',
    },
    java: {
      como: 'Se le acerca una interfaz puesta de cota. La clase tiene que haber dicho que la implementa.',
    },
    python: { como: 'Se le acerca `typing.Protocol`, que mira una herramienta aparte, antes de ejecutar.' },
    rust: {
      como: 'Se le acerca un rasgo. Hay que escribir un `impl` para cada tipo, y el cuerpo de la función se comprueba con él.',
    },
    cuda: { como: 'Igual que en C++, con un compilador que admita C++20.' },
  },
  vecinos: [
    {
      termino: 'clase-de-tipos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí se apunta qué tipos pertenecen. Aquí pertenece cualquiera que tenga las operaciones.',
    },
    { termino: 'parametro-de-plantilla', vinculo: 'presupone', explicacion: 'Es por lo que se pregunta.' },
    {
      termino: 'expresion-requires',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera de escribir casi todos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.9' },
    { recurso: '08-paper-2017-stroustrup-p0557r1-good-concepts', lugar: '§1, pág. 2' },
  ],
});
