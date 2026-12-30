import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametro-plantilla-de-plantilla',
  nombre: 'parámetro que es una plantilla',
  ingles: 'template template parameter',
  variantes: ['parámetro plantilla de plantilla', 'template template parameter'],
  necesidad:
    'Una pila de `T` quiere que quien la usa elija dónde guardar los elementos, y rellenar ella misma el `T` de ese contenedor.',
  definicion:
    'Un [[parametro-de-plantilla|parámetro de plantilla]] cuyo argumento es el nombre de otra plantilla, sin rellenar. En `Pila<int, std::vector>` es `std::vector`.',
  frontera: 'No acepta un tipo. `std::vector<int>` ya está relleno, y ahí no vale.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: '`template` otra vez, dentro de los ángulos.',
      codigo: 'template <typename T, template <typename> class C>\nclass Pila;',
    },
    java: { noExiste: 'Un parámetro no puede llevar argumentos, y `C<T>` no compila.' },
    python: { noExiste: 'Una función puede recibir una clase como un objeto más.' },
    rust: { noExiste: 'Se rodea con un rasgo que tiene un tipo asociado.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'parametro-de-plantilla',
      vinculo: 'es-un',
      explicacion: 'Se rellena con una plantilla en lugar de con un tipo.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.4.4' }],
});
