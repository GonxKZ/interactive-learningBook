import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prolongacion-de-vida',
  nombre: 'prolongación de vida',
  ingles: 'lifetime extension',
  variantes: ['prolongación de la vida', 'lifetime extension', 'prolonga la vida'],
  necesidad:
    'Si `int const& r = doble(4);` guardara una referencia a algo que muere en el punto y coma, no se podría usar nunca.',
  definicion:
    'La regla por la que un [[objeto-temporal]] dura lo mismo que la referencia que se liga a él al declararla.',
  frontera:
    'Vale para la referencia que se liga directamente al temporal o a un trozo suyo. Si por medio hay una función que devuelve otra referencia, el temporal muere en su punto y coma.',
  falsosAmigos: [
    {
      palabra: 'tiempo de vida',
      idioma: 'es',
      aclaracion:
        'En Rust un *lifetime* es el tramo de código en el que se puede usar una referencia. Escribirlo no alarga la vida de nada.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay referencias que ligar.' },
    cpp: {
      como: 'Con una referencia `const` o con una `&&`, y desde C++23 también en la cabecera de un `for`.',
      codigo: 'Faro const& dos = encender("dos");',
    },
    java: { noExiste: 'No hace falta.' },
    python: { noExiste: 'No hace falta.' },
    rust: {
      como: 'Un temporal al que se le toma la referencia en un `let` dura hasta el final del bloque.',
      codigo: 'let r = &doble(4);',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'objeto-temporal', vinculo: 'presupone', explicacion: 'Es lo que dura más.' },
    {
      termino: 'referencia-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que queda cuando la regla no llega.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.7, párrs. 6 y 7' }],
});
