import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aviso-de-terminacion',
  nombre: 'aviso de terminación',
  ingles: 'completion notification',
  variantes: ['avisos de terminación', 'completion notification'],
  necesidad:
    'Con un disco no sirve preguntar si está listo, porque lo que tarda es la propia lectura. Hace falta encargarla entera y que alguien diga cuándo ha acabado.',
  definicion:
    'Mensaje del núcleo que dice que una operación encargada antes ha terminado, con su resultado. Los datos ya están en el búfer que se dio al encargarla. En Linux lo da `io_uring`, y en Windows, los puertos de terminación.',
  frontera:
    'Desde que se encarga la operación hasta que llega el aviso, el búfer es del núcleo. Reutilizarlo o liberarlo antes estropea datos. Y los avisos pueden llegar en otro orden que los encargos, así que cada uno tiene que decir de cuál es.',
  falsosAmigos: [
    {
      palabra: 'asíncrono',
      idioma: 'es',
      aclaracion:
        'Que una llamada se llame asíncrona no asegura que vuelva enseguida. La `io_submit` de Linux se queda esperando con muchas operaciones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En Linux, con `io_uring`. POSIX define `aio_read`, que en glibc se hace con hilos.',
    },
    cpp: {
      como: 'La biblioteca estándar no lee ni escribe archivos así. Asio presenta todo como operaciones que avisan al terminar.',
    },
    java: {
      como: '`AsynchronousSocketChannel` y `AsynchronousFileChannel` reciben un `CompletionHandler`, al que llaman cuando la operación acaba.',
    },
    python: {
      como: 'En Windows, `asyncio` usa los puertos de terminación con `ProactorEventLoop`. En Unix trabaja con avisos de disponibilidad.',
    },
    rust: {
      como: 'La biblioteca estándar no lo trae. Hay crates sobre `io_uring`, y suelen pedir la propiedad del búfer mientras dura la operación para que nadie lo toque.',
    },
    cuda: {
      como: 'Se encarga trabajo a la GPU y se pregunta con `cudaStreamQuery`, o se pide con `cudaLaunchHostFunc` que se llame a una función de la CPU cuando acabe lo anterior.',
    },
  },
  vecinos: [
    {
      termino: 'aviso-de-disponibilidad',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel llega antes de hacer el trabajo y este, después.',
    },
    {
      termino: 'proactor',
      vinculo: 'se-distingue-de',
      explicacion: 'El Proactor es la manera de organizar el programa alrededor de estos avisos.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '«3. Serve many clients with each server thread, and use asynchronous I/O»',
    },
    { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§1.0 y §4.1' },
  ],
});
