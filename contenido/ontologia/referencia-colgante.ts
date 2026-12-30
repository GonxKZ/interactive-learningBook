import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-colgante',
  nombre: 'referencia colgante',
  ingles: 'dangling reference',
  variantes: ['referencias colgantes', 'dangling reference'],
  necesidad:
    'Una referencia se escribe igual que el objeto, así que cuando el objeto ha muerto no hay nada en la línea que lo delate. Hace falta un nombre para poder preguntar por ella.',
  definicion: 'Una [[referencia]] a un [[objeto]] cuya vida ya ha terminado.',
  frontera:
    'Que exista no es un error. Lo es usarla para leer o escribir. No se puede comprobar en el programa, porque una referencia no se compara con nulo ni se pregunta si sigue valiendo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay referencias. Pasa lo mismo con los punteros.' },
    cpp: {
      como: 'Al devolver una a algo local, al guardar una a un temporal o a un elemento de un `std::vector` que luego crece.',
      codigo: 'int const& mejor = std::max(3, 7);',
    },
    java: { noExiste: 'Un objeto al que llega alguna referencia no se recoge.' },
    python: { noExiste: 'Un objeto al que llega alguna referencia no se recoge.' },
    rust: {
      noExiste: 'El compilador rechaza el programa si una referencia puede durar más que su objeto.',
    },
    cuda: {
      como: 'Como en C++. Además, una referencia a algo de la memoria del procesador no sirve dentro de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el mismo problema con un puntero, que al menos se ve en la línea.',
    },
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion: 'Cuelga porque dura más que la vida del objeto.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.7, párr. 6, nota 7' }],
});
