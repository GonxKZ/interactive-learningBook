import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asincronia-y-no-bloqueo',
  nombre: 'asincronía y no bloqueo',
  ingles: 'asynchronous and non-blocking',
  variantes: ['asynchronous', 'non-blocking', 'no bloqueante', 'operación asíncrona'],
  necesidad:
    'Leer de la red o del disco puede tardar millones de instrucciones. Un hilo que se queda dentro de la llamada no hace nada mientras tanto, y a veces no se le puede dejar parado.',
  definicion:
    'Dos maneras de pedir algo sin quedarse esperando. Una llamada no bloqueante termina enseguida, con el dato o con un «ahora no». Una asíncrona deja la operación en marcha y vuelve, y el dato aparece más tarde donde se había dicho.',
  frontera:
    'La pregunta que las separa es qué queda en marcha cuando la llamada vuelve. En la no bloqueante, nada, y hay que repetirla. En la asíncrona queda una operación que todavía va a escribir en la memoria del programa. Muchos textos usan las dos palabras para lo mismo.',
  falsosAmigos: [
    {
      palabra: 'non-blocking',
      idioma: 'en',
      aclaracion:
        'En las estructuras de datos sin cerrojos quiere decir otra cosa: que un hilo parado no puede impedir que los demás avancen.',
    },
    {
      palabra: 'asíncrono',
      idioma: 'es',
      aclaracion: 'En un circuito o en un cable quiere decir que no hay un reloj común a los dos lados.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En POSIX, `O_NONBLOCK` hace que `read` no espere, y `aio_read` deja la lectura en marcha.',
      codigo: 'fcntl(fd, F_SETFL, O_NONBLOCK);\naio_read(&pedido);',
    },
    cpp: {
      como: 'La norma no tiene entrada y salida asíncronas. `std::async` deja en marcha una función, y su futuro dice cuándo ha acabado.',
    },
    java: {
      como: 'Un `SocketChannel` se puede poner en modo no bloqueante, y `AsynchronousFileChannel` avisa al terminar.',
      codigo: 'canal.configureBlocking(false);',
    },
    python: {
      como: '`socket.setblocking(False)` cambia el modo de un conector. En `asyncio`, `await` cede el turno al bucle hasta que el dato está.',
      codigo: 'datos = await lector.read(100)',
    },
    rust: {
      como: '`set_nonblocking(true)` hace que la lectura devuelva `WouldBlock`. Con `async`, ese aviso lo gestiona el ejecutor.',
      codigo: 'conexion.set_nonblocking(true)?;',
    },
    cuda: {
      como: 'Lanzar un cálculo es asíncrono. La llamada vuelve enseguida, y `cudaStreamSynchronize` espera a que la tarjeta acabe.',
    },
  },
  vecinos: [
    {
      termino: 'llamada-al-sistema',
      vinculo: 'presupone',
      explicacion: 'La diferencia está en qué promete el núcleo cuando devuelve el control al programa.',
    },
    {
      termino: 'sondeo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Preguntar muchas veces seguidas es una forma de usar una operación no bloqueante, y la que más procesador gasta.',
    },
    {
      termino: 'hilo',
      vinculo: 'alternativa-a',
      explicacion:
        'Con un hilo para cada espera se puede usar la llamada corriente, que bloquea, y pagar una pila por cada una.',
    },
  ],
  citas: [{ recurso: 'ostep-2023-ch33', lugar: 'p. 3 y §33.6' }],
});
