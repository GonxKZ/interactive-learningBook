import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contaminacion-del-heap',
  nombre: 'contaminación del heap',
  ingles: 'heap pollution',
  variantes: ['contaminar el heap', 'contaminación del montón', 'contaminar el montón'],
  necesidad:
    'Una variable dice `List<String>`, y en la lista hay un número. El programa sigue, y se cae más tarde en una línea que está bien.',
  definicion:
    'Que una variable de un tipo con argumentos lleve a un objeto que no es de ese tipo. En Java puede pasar porque, con los tipos borrados, nadie lo comprueba en el momento.',
  frontera:
    'La memoria está bien. Cada objeto sabe su clase, y no se lee ninguno como si fuera otro. Lo que falla es una conversión, con su excepción.',
  falsosAmigos: [
    {
      palabra: 'heap corruption',
      idioma: 'en',
      aclaracion:
        'Es escribir fuera de un bloque y estropear los datos del asignador, en C o en C++. Ahí no hay ninguna excepción que avise.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay tipos con argumentos que se puedan incumplir.' },
    cpp: { noExiste: 'Un `std::vector<int>` no se puede hacer pasar por otro sin escribir una conversión.' },
    java: {
      como: 'Hace falta una operación que haya dado un aviso `unchecked`, o un array de genéricos en una variable de otro tipo.',
      codigo: 'List cruda = textos; cruda.add(1944);',
    },
    python: {
      noExiste:
        'Las anotaciones no prometen nada al ejecutar. Una `list[str]` con un número dentro es una lista normal.',
    },
    rust: { noExiste: 'No hay tipos crudos.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'tipo-crudo',
      vinculo: 'presupone',
      explicacion: 'Es por donde suele entrar lo que no debía.',
    },
    {
      termino: 'borrado-de-genericos',
      vinculo: 'presupone',
      explicacion: 'Si la lista supiera de qué es, lo rechazaría al meterlo.',
    },
  ],
  citas: [{ recurso: '09-2026-jls27', lugar: '§4.12.2, p. 99' }],
});
