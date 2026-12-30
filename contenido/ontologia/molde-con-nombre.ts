import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'molde-con-nombre',
  nombre: 'molde con nombre',
  ingles: 'named cast',
  variantes: ['moldes con nombre', 'molde', 'cast con nombre'],
  necesidad:
    'Al leer `(T*)p` no se sabe si se quita un `const`, se baja por una jerarquía o se miran los bytes de otra cosa. Son riesgos muy distintos, escritos igual.',
  definicion:
    'Cada una de las cuatro formas de pedir una conversión diciendo de qué clase es. Son `static_cast`, `const_cast`, `reinterpret_cast` y `dynamic_cast`.',
  frontera:
    'El nombre limita lo que se puede hacer. No comprueba que esté bien, y de los cuatro solo `dynamic_cast` mira el objeto con el programa en marcha.',
  falsosAmigos: [
    {
      palabra: 'cast',
      idioma: 'en',
      aclaracion:
        'Es el molde en el que se vierte algo para que tome su forma. El valor de partida no cambia.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Solo hay `(tipo)valor`, que en C no puede hacer tantas cosas porque no hay clases.' },
    cpp: { como: 'Los cuatro son palabras del lenguaje.', codigo: 'static_cast<int>(3.9)' },
    java: { noExiste: 'Solo hay `(Tipo) valor`. Entre objetos comprueba siempre.' },
    python: { noExiste: 'Se llama al tipo como a una función, y lo que sale es otro objeto.' },
    rust: {
      como: '`as` hace las de los números y los punteros. Mirar los mismos bits como otro tipo se pide con `transmute`, dentro de `unsafe`, o con funciones como `f32::to_bits`.',
    },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    { termino: 'conversion-explicita', vinculo: 'es-un', explicacion: 'Es la que dice su intención.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.1.7 y §§7.6.1.9 a 7.6.1.11' }],
});
