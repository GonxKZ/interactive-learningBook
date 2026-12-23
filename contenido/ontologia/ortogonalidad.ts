import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ortogonalidad',
  nombre: 'ortogonalidad',
  ingles: 'orthogonality',
  variantes: ['ortogonal', 'ortogonales', 'orthogonality', 'orthogonal'],
  necesidad:
    'Un lenguaje tiene muchas piezas y habría que aprenderse cuáles se pueden juntar con cuáles. Sería más corto que se pudieran juntar todas.',
  definicion:
    'Lo que tiene un diseño cuando cada pieza se puede combinar con cualquier otra y significa lo mismo en todas las combinaciones.',
  frontera:
    'Un diseño puede ser ortogonal y no ser sencillo. Si de cada pareja sale una construcción, hay que hacerlas y entenderlas todas, aunque algunas no las use nadie.',
  falsosAmigos: [
    {
      palabra: 'ortogonal',
      idioma: 'es',
      aclaracion:
        'En geometría es formar un ángulo recto. La palabra viene de ahí, porque uno se puede mover en una dirección sin moverse nada en la otra.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo es a medias. Una función puede devolver un entero, un puntero o una estructura, y no puede devolver un array.',
      codigo: 'struct Fila una(void);',
    },
    cpp: {
      como: 'Un array como los de C tampoco se devuelve. `std::array` sí, porque es una clase.',
      codigo: 'std::array<int, 3> una();',
    },
    java: {
      como: 'Un método devuelve lo que sea. En cambio, un `int` no vale para rellenar un tipo genérico.',
      codigo: 'List<Integer> notas;  // List<int> no compila',
    },
    rust: {
      como: 'Una función devuelve arrays, tuplas u otras funciones, y un `if` da un valor.',
      codigo: 'let n = if vacia { 0 } else { 7 };',
    },
    cuda: {
      como: 'Un kernel tiene que devolver `void`. Las demás funciones, lo mismo que en C++.',
      codigo: '__global__ void suma(float *v);',
    },
    python: {
      como: 'Una función devuelve cualquier valor, también otra función o una clase.',
      codigo: 'def fabrica(): return lambda x: x + 1',
    },
  },
  vecinos: [],
  citas: [{ recurso: '05-1973-hoare-hints-on-programming-language-design', lugar: '§13.3.1, p. 5' }],
});
