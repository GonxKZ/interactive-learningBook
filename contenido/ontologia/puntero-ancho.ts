import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-ancho',
  nombre: 'puntero ancho',
  ingles: 'wide pointer',
  variantes: ['punteros anchos', 'wide pointer', 'fat pointer', 'puntero gordo'],
  necesidad:
    'Hay valores cuyo tamaño no se sabe al compilar, como un trozo de vector o un objeto rasgo. Con la dirección no basta para usarlos.',
  definicion:
    'Una referencia o un puntero que ocupa el doble porque lleva algo más que la dirección. En `&[T]` y `&str` es la longitud, y en `&dyn Rasgo`, la dirección de la tabla del tipo.',
  frontera:
    'Los dos datos van juntos, uno al lado del otro, y al pasarlos a una función viajan en dos registros.',
  falsosAmigos: [
    {
      palabra: 'fat pointer',
      idioma: 'en',
      aclaracion:
        'Es el nombre antiguo, y el que usan casi todos los libros. La referencia de Rust escribe *wide*.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pasan el puntero y la longitud por separado, como en `memcpy`.' },
    cpp: {
      como: '`std::span` y `std::string_view` son lo mismo hecho con una clase. Un puntero a clase con virtuales no es ancho.',
    },
    java: { noExiste: 'Las referencias son todas iguales. La longitud y la clase están en el objeto.' },
    python: { noExiste: 'Los nombres llevan a objetos, y todo lo demás está en el objeto.' },
    rust: {
      como: 'Lo son las referencias a lo que no tiene tamaño fijo.',
      codigo: 'size_of::<&u8>();       // 8\nsize_of::<&[u8]>();     // 16\nsize_of::<&dyn Forma>() // 16',
    },
    cuda: { noExiste: 'Se pasan el puntero y la longitud por separado.' },
  },
  vecinos: [
    { termino: 'objeto-rasgo', vinculo: 'parte-de', explicacion: 'Es la forma que tiene de llegar a él.' },
  ],
  citas: [
    {
      recurso: '10-2026-the-rust-reference-print',
      lugar: '«Pointers and references layout» y «Dynamically sized types»',
    },
  ],
});
