import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cola-de-eventos',
  nombre: 'cola de eventos',
  ingles: 'event queue',
  variantes: ['colas de eventos', 'event queue', 'message queue'],
  necesidad:
    'Una parte del programa quiere que otra haga algo, y si la llama tiene que esperar a que acabe. Hacerlo puede tardar, o puede que la otra parte no esté en un buen momento.',
  definicion:
    'Cola en la que quien quiere algo lo deja apuntado y sigue. Quien lo tiene que hacer la mira cuando le conviene, y atiende lo que haya en el orden en que llegó.',
  frontera:
    'Separa a los dos en el tiempo, y no solo en el código. Quien envía no recibe respuesta. Entre que se envía y se atiende, el programa ha cambiado, así que el evento tiene que llevar dentro lo que haga falta.',
  falsosAmigos: [
    {
      palabra: 'event loop',
      idioma: 'en',
      aclaracion: 'Es el bucle que saca los eventos y los reparte. La cola es de donde los saca.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un array y dos números. SDL trae una hecha con lo que pasa en el teclado y el ratón.',
      codigo: 'SDL_Event e;\nwhile (SDL_PollEvent(&e)) atiende(&e);',
    },
    cpp: { como: 'Un `std::vector` que se vacía entero en cada vuelta, o un array circular.' },
    java: {
      como: 'Las ventanas de Swing tienen una, y `invokeLater` apunta en ella lo que hay que hacer.',
      codigo: 'SwingUtilities.invokeLater(() -> marcador.repaint());',
    },
    python: { como: 'Para un hilo basta `collections.deque`. Entre varios, `queue.Queue`.' },
    rust: {
      como: 'Un `VecDeque` si es de un solo hilo. Entre hilos, un canal de `std::sync::mpsc`.',
    },
    cuda: { como: 'Lo que se manda a la GPU va a un flujo, que es una cola, y la CPU sigue sin esperar.' },
  },
  vecinos: [
    {
      termino: 'observer',
      vinculo: 'se-distingue-de',
      explicacion:
        'Observer separa a quien avisa de quien escucha, pero al avisar hay que esperar a que todos terminen.',
    },
    {
      termino: 'bufer-circular',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera corriente de tener una cola que no pide memoria.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_event_queue', lugar: '«The Pattern»' }],
});
