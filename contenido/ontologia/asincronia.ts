import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asincronia',
  nombre: 'asincronía',
  ingles: 'asynchrony',
  variantes: ['asíncrono', 'asíncrona', 'asíncronos', 'asíncronas', 'asynchronous', 'async'],
  necesidad:
    'Un programa pide algo a la red y la respuesta tarda diez mil veces más que la petición. Si el hilo se queda quieto hasta que llegue, hace falta un hilo por cada cosa que se espera.',
  definicion:
    'Manera de organizar un programa en la que pedir algo y recibirlo son dos momentos separados. Entre uno y otro, el hilo que lo pidió hace otras cosas.',
  frontera:
    'No dice nada de cuántas cosas ocurren en el mismo instante. Un programa asíncrono puede tener un solo hilo y no hacer nunca dos a la vez. Lo que se solapa son las esperas.',
  falsosAmigos: [
    {
      palabra: 'paralelo',
      idioma: 'es',
      aclaracion:
        'Algo es paralelo si se ejecuta en varios procesadores al mismo tiempo. Repartir una cuenta entre ocho núcleos es paralelo y puede no tener nada de asíncrono.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se le pregunta al sistema qué descriptores tienen algo, con `poll` o `epoll`, y lo que cada conexión recuerda se guarda en un `struct`.',
      codigo: 'int n = poll(conexiones, cuantas, -1);',
    },
    cpp: {
      como: 'Desde C++20 hay corutinas con `co_await`. Quién las hace seguir no está en la norma y lo pone una biblioteca.',
      codigo: 'auto nombre = co_await lee(conexion);',
    },
    cuda: {
      como: 'Lanzar un kernel devuelve el control enseguida. La CPU sigue, y cuando necesita el resultado espera con `cudaDeviceSynchronize`.',
      codigo:
        'suma<<<bloques, hilos>>>(a, b);\n// aquí la GPU puede no haber empezado\ncudaDeviceSynchronize();',
    },
    python: {
      como: 'Con `async def` y `await`, y un bucle de eventos que se pone en marcha con `asyncio.run`.',
      codigo: 'async def saluda(entrada):\n    nombre = await entrada.read(100)\n    return nombre',
    },
    java: {
      como: 'Con `CompletableFuture` y funciones encadenadas. Desde Java 21 se puede evitar casi siempre con un hilo virtual, que espera como uno corriente.',
      codigo: 'pide(url).thenApply(texto -> texto.length()).thenAccept(this::guarda);',
    },
    rust: {
      como: 'Con `async fn` y `.await`. El lenguaje no trae bucle, y se elige una biblioteca que lo ponga.',
      codigo: 'let nombre = lee(&mut conexion).await?;',
    },
  },
  vecinos: [
    {
      termino: 'bucle-de-eventos',
      vinculo: 'se-implementa-con',
      explicacion: 'Es quien espera por todos y avisa a cada uno de lo suyo.',
    },
    {
      termino: 'futuro',
      vinculo: 'se-implementa-con',
      explicacion: 'Representa la respuesta mientras no llega.',
    },
    {
      termino: 'hilo-virtual',
      vinculo: 'alternativa-a',
      explicacion: 'Resuelve el mismo problema sin separar en el texto la petición de la respuesta.',
    },
  ],
  citas: [
    { recurso: 'ostep-2023-ch33', lugar: '§33.1 y §33.2, pp. 1 a 3' },
    { recurso: '09-2015-pep-0492-coroutines-async-await', lugar: '«Abstract»' },
  ],
});
