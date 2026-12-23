import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-tipo',
  nombre: 'objeto tipo',
  ingles: 'type object',
  variantes: ['objetos tipo', 'type object'],
  necesidad:
    'Hay cien clases de enemigo que solo se distinguen en unos números y unos textos. Con una clase del lenguaje para cada una, cambiar un número obliga a compilar.',
  definicion:
    'Objeto que representa una clase de cosas y guarda lo que tienen en común. Cada cosa apunta al suyo, y crear una clase nueva es crear otro objeto.',
  frontera:
    'Sirve para lo que se puede escribir como un dato. Dar a una clase una conducta que no tenga ninguna otra vuelve a pedir código. El compilador tampoco sabe que existen, y las comprobaciones que hacía hay que escribirlas.',
  falsosAmigos: [
    {
      palabra: 'type object',
      idioma: 'en',
      aclaracion:
        'En CPython se llama así al `PyTypeObject`, el `struct` que hay detrás de cada clase del lenguaje. Es la misma idea, hecha por el intérprete.',
    },
  ],
  lenguajes: {
    c: { como: 'Un `struct` con los datos del tipo, y un puntero a él en cada objeto.' },
    cpp: {
      como: 'Igual que en C. El puntero ocupa lo mismo que el de la tabla de funciones virtuales.',
      codigo: 'struct Dron {\n    const Tipo* tipo;\n    int vida;\n};',
    },
    java: { como: 'Un `record` por tipo, leído de un archivo y guardado en un `Map` por su nombre.' },
    python: { como: 'No suele hacer falta. Las clases son objetos y se pueden crear con `type` en marcha.' },
    rust: { como: 'Una referencia, un `Rc<Tipo>` o el número del tipo dentro de un `Vec`.' },
    cuda: { como: 'Una tabla de tipos en un array, y en cada objeto su número.' },
  },
  vecinos: [
    {
      termino: 'flyweight',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos comparten un objeto entre muchos. Flyweight lo hace por la memoria, y el objeto tipo, para que haya clases que el compilador no conoce.',
    },
    {
      termino: 'prototype',
      vinculo: 'alternativa-a',
      explicacion:
        'Un prototipo se copia entero para tener otro igual. El objeto tipo no se copia, y todos miran al mismo.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_type_object', lugar: '«The Pattern» y «A class for a class»' }],
});
