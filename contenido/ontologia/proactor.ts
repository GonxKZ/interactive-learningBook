import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proactor',
  nombre: 'Proactor',
  ingles: 'Proactor',
  variantes: ['proactor', 'proactores'],
  necesidad:
    'Un hilo atiende a muchas conexiones y por cada mensaje entra varias veces en el núcleo, para preguntar, para leer y para contestar. Algunos sistemas pueden hacer la lectura entera por su cuenta y avisar al final.',
  definicion:
    'Manera de organizar un programa en la que se encargan operaciones al sistema operativo, con el búfer en el que hay que dejar los datos, y se llama a quien las encargó cuando están terminadas.',
  frontera:
    'Desde el encargo hasta el aviso, el búfer es del sistema y no se puede tocar ni liberar. Hace falta uno por cada operación pendiente, aunque tarde una hora. Necesita un sistema que sepa hacer las operaciones sin que nadie espere.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'En Linux, con `io_uring`. En Windows, con los puertos de terminación.' },
    cpp: {
      como: 'Asio ofrece esta forma en todos los sistemas. Donde el sistema no la tiene, la imita con un Reactor.',
      codigo: 'socket.async_read_some(buffer, hecho);',
    },
    java: { como: '`AsynchronousSocketChannel`, con un `CompletionHandler`.' },
    python: { como: 'En Windows, `asyncio` usa un bucle que se llama `ProactorEventLoop`.' },
    rust: { como: 'La biblioteca `tokio-uring` pide que se le entregue el búfer y lo devuelve al acabar.' },
    cuda: { como: 'Se parece a encargar una copia en un flujo y apuntar una función para cuando acabe.' },
  },
  vecinos: [
    {
      termino: 'reactor',
      vinculo: 'alternativa-a',
      explicacion:
        'El Reactor avisa de que se puede leer. Le basta un búfer para todos, y entra más veces en el núcleo.',
    },
    {
      termino: 'aviso-de-terminacion',
      vinculo: 'presupone',
      explicacion: 'El sistema tiene que saber decir que algo ha terminado, y no solo que se puede empezar.',
    },
  ],
  citas: [{ recurso: '16_pap_1997_pyarali_harrison_schmidt_proactor_pattern', lugar: '§1 y §6.1, p. 1 y 7' }],
});
