import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-dependiente-de-argumentos',
  nombre: 'búsqueda dependiente de argumentos',
  ingles: 'argument-dependent lookup',
  variantes: ['ADL', 'búsqueda de Koenig', 'Koenig lookup'],
  necesidad:
    'En `std::cout << p` no hay sitio para escribir de qué espacio de nombres es el operador, y el de `Punto` está en `geo`.',
  definicion:
    'La segunda búsqueda que se hace al llamar a una función sin decir de dónde es. Mira en los espacios de nombres donde se declararon los tipos de los argumentos, y añade lo que encuentre a lo de la [[busqueda-no-calificada|búsqueda de siempre]].',
  frontera:
    'No se hace si la primera ha encontrado un método, una función declarada en el bloque o algo que no es una función. Un `int` no tiene espacio de nombres, y con él no añade nada.',
  falsosAmigos: [
    {
      palabra: 'Koenig lookup',
      idioma: 'en',
      aclaracion: 'Lleva el nombre de Andrew Koenig, que la propuso al comité.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene espacios de nombres.' },
    cpp: { como: 'Con cualquier llamada sin calificar.', codigo: 'geo::Punto p;\nnorma(p);  // geo::norma' },
    java: { noExiste: 'Un método se busca en el objeto o en la clase que se nombra.' },
    python: { noExiste: 'Una función se busca solo por su nombre.' },
    rust: {
      noExiste:
        'Un método de un rasgo se encuentra por el tipo del objeto, y el rasgo tiene que estar importado.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'espacio-de-nombres', vinculo: 'presupone', explicacion: 'Es donde mira.' },
    {
      termino: 'busqueda-no-calificada',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquella sigue los sitios donde está escrita la llamada, y esta, los tipos de lo que se le da.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.5.4' },
    { recurso: '07-guide-2026-stroustrup-glossary', lugar: '«argument-based lookup»' },
  ],
});
