import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reactor',
  nombre: 'Reactor',
  ingles: 'Reactor',
  variantes: ['reactor', 'reactores'],
  necesidad:
    'Un servidor tiene miles de conexiones abiertas y casi todas están calladas. Dar un hilo a cada una para que espere gasta memoria en gente que no dice nada.',
  definicion:
    'Manera de organizar un programa en la que un hilo espera a que alguna conexión de una lista esté lista para usarse, busca en una tabla quién se ocupa de ella y lo llama. Cada uno lee lo que hay, contesta y vuelve.',
  frontera:
    'A quien está atendiendo no se le puede quitar el turno. Si espera a algo o tarda, se paran todos los demás. Avisa de que ya se puede leer, y la lectura la hace el programa.',
  falsosAmigos: [
    {
      palabra: 'reactive',
      idioma: 'en',
      aclaracion:
        'La programación reactiva describe valores que se recalculan cuando cambian otros. Puede ir encima de un Reactor o no.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un bucle con `epoll_wait`, y en cada conexión un puntero a función con sus datos. libevent y libuv lo dan hecho.',
    },
    cpp: {
      como: 'Una clase con el bucle y una interfaz para los manejadores. Asio lo usa por dentro en Linux.',
      codigo: 'class Manejador {\n    virtual bool listo() = 0;\n};',
    },
    java: { como: 'Un `Selector` de `java.nio`, y un bucle que recorre las claves que están listas.' },
    python: { como: 'El módulo `selectors`, y encima el bucle de `asyncio`.' },
    rust: { como: 'La biblioteca `mio` es eso, y Tokio está montado sobre ella.' },
    cuda: { como: 'No tiene equivalente. Un núcleo de la GPU no atiende conexiones.' },
  },
  vecinos: [
    {
      termino: 'proactor',
      vinculo: 'se-distingue-de',
      explicacion: 'El Proactor avisa cuando la lectura ya está hecha, y el búfer hay que darlo antes.',
    },
    {
      termino: 'bucle-de-eventos',
      vinculo: 'se-implementa-con',
      explicacion: 'El bucle es la parte que espera. El Reactor dice además cómo se reparte lo que llega.',
    },
  ],
  citas: [{ recurso: '16_pap_1995_schmidt_reactor_event_demultiplexing_pattern', lugar: '§6, p. 2' }],
});
