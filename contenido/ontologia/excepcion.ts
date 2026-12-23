import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'excepcion',
  nombre: 'excepción',
  ingles: 'exception',
  variantes: ['excepciones', 'exception', 'exceptions', 'lanzar una excepción', 'objeto excepción'],
  necesidad:
    'Una función no puede hacer su trabajo, y quien sabría qué hacer está varias llamadas más arriba.',
  definicion:
    'Objeto que se lanza cuando algo ha ido mal. La ejecución deja lo que estaba haciendo y sigue en el sitio más cercano que haya dicho que recoge los de ese tipo.',
  frontera:
    'No es una manera de devolver un valor. Está pensada para lo que pasa pocas veces, y lanzar una cuesta miles de instrucciones.',
  falsosAmigos: [
    {
      palabra: 'excepción del procesador',
      idioma: 'es',
      aclaracion: 'La que levanta el hardware, por ejemplo al dividir entre cero. No la recoge un `catch`.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se devuelve un código, o se salta con `longjmp`.' },
    cpp: {
      como: 'Con `throw`, y casi cualquier objeto vale.',
      codigo: 'throw std::runtime_error("no se abre");',
    },
    java: {
      como: 'Con `throw`, y tiene que derivar de `Throwable`.',
      codigo: 'throw new IOException("no se abre");',
    },
    python: {
      como: 'Con `raise`. También se usan para cosas normales, como acabar un bucle.',
      codigo: 'raise ValueError("no es un número")',
    },
    rust: { noExiste: 'Los fallos se devuelven en un `Result`. `panic!` es para lo que no tiene arreglo.' },
    cuda: { noExiste: 'En el código de la GPU no se admiten `throw`, `try` ni `catch`.' },
  },
  vecinos: [
    {
      termino: 'codigo-de-error',
      vinculo: 'alternativa-a',
      explicacion: 'Un valor que se devuelve y que hay que mirar.',
    },
    { termino: 'manejo-de-excepciones', vinculo: 'parte-de', explicacion: 'Es lo que se lanza y se recoge.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.2' },
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: 'pp. 1 a 5' },
  ],
});
