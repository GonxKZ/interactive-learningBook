import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despertador',
  nombre: 'despertador',
  ingles: 'waker',
  variantes: ['despertadores', 'waker', 'wakers', '`Waker`'],
  necesidad:
    'Un futuro que dice «todavía no» tendría que volver a ser preguntado una y otra vez, y casi siempre para nada.',
  definicion:
    'Un valor que un futuro recibe cada vez que le preguntan. Lo guarda quien sabe cuándo habrá terminado la espera, y al llamarlo avisa de que ya se puede volver a preguntar.',
  frontera:
    'No lleva ningún resultado y no ejecuta el futuro. Avisar de más solo hace perder una pregunta. No avisar deja al futuro parado para siempre.',
  falsosAmigos: [
    {
      palabra: 'callback',
      idioma: 'en',
      aclaracion:
        'Una función de aviso hace lo que queda por hacer. El despertador solo mete al futuro en la cola, y lo que queda por hacer lo sabe él.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se avisa con una variable de condición o escribiendo en un descriptor.' },
    cpp: { como: 'El `coroutine_handle` que recibe `await_suspend`, que además hace seguir a la corutina.' },
    java: { como: '`LockSupport.unpark`, que despierta a un hilo concreto.' },
    python: { como: 'El bucle de `asyncio` apunta en cada futuro qué tarea lo espera.' },
    rust: {
      como: 'Un `Waker`, que se saca del `Context`.',
      codigo: 'let avisa_a = contexto.waker().clone();',
    },
    cuda: { noExiste: 'La CPU se entera preguntando o esperando a la cola de la tarjeta.' },
  },
  vecinos: [
    {
      termino: 'ejecutor-asincrono',
      vinculo: 'parte-de',
      explicacion: 'Lo hace el ejecutor, y decide qué pasa cuando alguien lo llama.',
    },
    {
      termino: 'futuro',
      vinculo: 'presupone',
      explicacion: 'El futuro lo recibe y se lo da a quien vaya a saber que ha terminado.',
    },
  ],
  citas: [{ recurso: '10-2026-rust-async-book-print', lugar: '«The runtime»' }],
});
