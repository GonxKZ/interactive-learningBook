import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'array',
  nombre: 'array',
  ingles: 'array',
  variantes: ['arrays'],
  necesidad:
    'Cuatro partículas se podrían guardar en cuatro variables. Con mil no, y tampoco se podría escribir un bucle que las recorriera, porque un nombre no se puede calcular.',
  definicion:
    'Varios valores del mismo tipo colocados seguidos en la memoria. A cada uno se llega por su índice, que en C empieza en 0.',
  frontera:
    'En C, un array no lleva apuntado cuántos elementos tiene, y nadie comprueba que el índice caiga dentro. Leer o escribir fuera es [[comportamiento-indefinido|comportamiento indefinido]].',
  falsosAmigos: [
    {
      palabra: 'vector',
      idioma: 'es',
      aclaracion:
        'En español se usa a veces por array. En C++, `std::vector` es otra cosa, un contenedor que puede crecer.',
    },
    {
      palabra: 'lista',
      idioma: 'es',
      aclaracion:
        'Una lista enlazada guarda los elementos dispersos, cada uno con la dirección del siguiente.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El tamaño se fija al crearlo. Al pasarlo a una función llega solo la dirección del primero.',
      codigo: 'struct particula caja[4];',
    },
    cpp: {
      como: 'El de C, y dos mejores para casi todo. `std::array` conserva su tamaño y `std::vector` puede crecer.',
    },
    java: {
      como: 'Es un objeto que conoce su longitud. Salirse lanza `ArrayIndexOutOfBoundsException`.',
    },
    python: {
      como: 'Lo que se usa a diario es la lista, que guarda referencias a objetos y puede crecer. El módulo `array` y NumPy guardan los valores seguidos.',
    },
    rust: {
      como: 'El tamaño es parte del tipo, `[Particula; 4]`. Salirse hace que el programa se pare con un mensaje.',
    },
    cuda: {
      como: 'Los de C++. La memoria de la GPU se pide casi siempre como un array y se recorre con un índice que sale del número de hilo.',
    },
  },
  vecinos: [
    {
      termino: 'struct',
      vinculo: 'se-distingue-de',
      explicacion:
        'En un array todos los elementos son del mismo tipo y se numeran. En una `struct` cada miembro tiene su tipo y su nombre.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.7.7.3 y §6.5.3.2',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§9.3.4.5',
    },
  ],
});
