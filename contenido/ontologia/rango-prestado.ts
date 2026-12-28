import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rango-prestado',
  nombre: 'rango prestado',
  ingles: 'borrowed range',
  variantes: ['rangos prestados'],
  necesidad:
    '`std::ranges::find(leer(), 7)` devolvería un iterador a un vector que se destruye al acabar la línea.',
  definicion:
    'Un [[rango]] cuyos iteradores siguen valiendo aunque el rango desaparezca, porque los elementos son de otro.',
  frontera:
    'Que los iteradores no dependan de él no quiere decir que valgan siempre. Dependen del dueño de los elementos, que también se puede morir.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Nadie comprueba de quién es un puntero.' },
    cpp: {
      como: 'Lo que cumple `std::ranges::borrowed_range`, como `std::string_view` y `std::span`. También una variable de cualquier contenedor.',
    },
    java: { noExiste: 'El recolector mantiene vivo lo que todavía se usa.' },
    python: { noExiste: 'La cuenta de referencias mantiene vivo lo que todavía se usa.' },
    rust: { como: 'La duración de cada referencia está en su tipo, y si el dueño muere antes no compila.' },
    cuda: { noExiste: 'Nadie comprueba de quién es un puntero.' },
  },
  vecinos: [
    {
      termino: 'rango',
      vinculo: 'es-un',
      explicacion: 'Es un rango del que se puede sacar un iterador sin peligro.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§26.4.2, párrs. 5 y 6; §26.5.5' }],
});
