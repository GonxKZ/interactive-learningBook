import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-circular',
  nombre: 'búfer circular',
  ingles: 'ring buffer',
  variantes: ['búferes circulares', 'cola circular', 'circular buffer'],
  necesidad:
    'De una cola se saca por delante. Si está en un array, o se corren todos los elementos cada vez que sale uno, o el principio del array se va quedando vacío mientras el final se acaba.',
  definicion:
    'Array en el que, al pasar de la última casilla, se sigue por la primera. Dos marcas dicen dónde empieza y dónde acaba lo ocupado, y meter o sacar por cualquiera de los dos lados mueve una marca y ningún elemento.',
  frontera:
    'Tiene la capacidad del array. Cuando se llena hay que mudarlo, rechazar lo que llega o pisar lo más viejo, y eso lo decide quien lo escribe. Si las dos marcas se guardan recortadas, vacío y lleno se confunden.',
  falsosAmigos: [
    {
      palabra: 'búfer',
      idioma: 'es',
      aclaracion:
        'Un búfer a secas es un trozo de memoria donde se dejan datos de paso. El [[bufer-de-fila|búfer de fila]] o el [[bufer-de-almacenamiento|de almacenamiento]] son piezas del hardware.',
    },
    {
      palabra: 'lista circular',
      idioma: 'es',
      aclaracion: 'Es una lista enlazada en la que el último nodo apunta al primero.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un array y dos enteros sin signo. Si la capacidad es una potencia de dos, el resto de la división se hace con una máscara.',
      codigo: 'cola[final++ & (CAPACIDAD - 1)] = x;',
    },
    cpp: {
      noExiste:
        'La biblioteca estándar no trae ninguno. `std::deque` hace lo mismo con bloques que no se mudan.',
    },
    java: {
      como: '`ArrayDeque` guarda los elementos en un array circular que crece cuando hace falta.',
    },
    python: {
      como: '`collections.deque` da las mismas operaciones con bloques enlazados. Con `maxlen`, al llenarse tira el del otro lado, como un búfer circular que pisa lo más viejo.',
      codigo: 'ultimos = deque(maxlen=8)',
    },
    rust: {
      como: '`VecDeque` es un búfer circular que crece. `as_slices` devuelve los dos trozos en los que puede estar partido.',
    },
    cuda: {
      noExiste: 'No hay ninguno en la biblioteca. Se escribe con un array y un contador atómico.',
    },
  },
  vecinos: [
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'Es un array corriente. Lo circular está en cómo se calcula la casilla.',
    },
    {
      termino: 'mascara-de-bits',
      vinculo: 'presupone',
      explicacion:
        'Con una capacidad potencia de dos, quedarse con los bits bajos da la casilla sin dividir.',
    },
  ],
  citas: [{ recurso: 'morin-ods-2015', lugar: '§2.3, pp. 51 a 53' }],
});
