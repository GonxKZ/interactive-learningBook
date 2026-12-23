import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-crudo',
  nombre: 'tipo crudo',
  ingles: 'raw type',
  variantes: ['tipos crudos', 'raw types'],
  necesidad:
    'Un método de antes de 2004 recibe una `List`. Hay que poder darle una `List<String>` sin tocarlo.',
  definicion:
    'El nombre de una clase o interfaz genérica usado sin sus argumentos, como `List` a secas. Sus métodos se ven ya borrados, y reciben y devuelven `Object` o la cota que sea.',
  frontera:
    '`List` no es lo mismo que `List<Object>` ni que `List<?>`. Por la primera se puede meter cualquier cosa y solo sale un aviso. Las otras dos se comprueban.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene tipos con parámetros.' },
    cpp: {
      noExiste:
        'Una plantilla sin argumentos no es un tipo. `std::vector v{1, 2}` los deduce, y sale un `std::vector<int>`.',
    },
    java: {
      como: 'Se admite para tratar con código anterior a los genéricos.',
      codigo: 'List cosas = new ArrayList<String>();',
    },
    python: { como: '`list` sin corchetes. Un comprobador de tipos lo lee como una lista de lo que sea.' },
    rust: { noExiste: 'Donde va un tipo hay que escribir algo, y `Vec<_>` es lo mínimo.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'borrado-de-genericos',
      vinculo: 'presupone',
      explicacion: 'Lo que se ve de la clase por un tipo crudo es lo que queda de ella después de borrar.',
    },
  ],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§4.8, pp. 81 a 83' },
    { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: '§8, p. 13' },
  ],
});
