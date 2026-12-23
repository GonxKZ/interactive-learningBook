import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'futuro',
  nombre: 'futuro',
  ingles: 'future',
  variantes: ['futuros', 'future', 'futures', 'promesa', 'promesas', 'promise', 'promises'],
  necesidad:
    'Una función pide algo que va a tardar y tiene que devolver algo ya. No puede devolver la respuesta, y quien la ha llamado necesita un sitio donde apuntar qué hará con ella.',
  definicion:
    'Objeto que representa un valor que todavía no ha llegado, con la lista de lo que hay que hacer cuando llegue.',
  frontera:
    'Llega una vez y ya no cambia. Para algo que da un valor detrás de otro, como los mensajes de una conexión, hace falta un futuro nuevo cada vez, o una cola.',
  falsosAmigos: [
    {
      palabra: 'promesa',
      idioma: 'es',
      aclaracion:
        'En JavaScript es este mismo objeto. En C++ son dos: el `promise` es el lado por el que alguien pone el valor, y el `future`, el lado por el que se recoge. La promesa de una corutina de C++20 es otra cosa más, el objeto que dice cómo se comporta.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No lo trae. Se imita con un `struct` que lleva el valor, si ha llegado y un puntero a función.',
    },
    cuda: {
      como: 'Un evento dice si la GPU ha llegado a un punto de su cola. No lleva ningún valor.',
      codigo: 'cudaEventRecord(evento, cola);\nbool ya = cudaEventQuery(evento) == cudaSuccess;',
    },
    cpp: {
      como: '`std::future` se espera con `get`, que bloquea el hilo. No tiene manera de apuntar una función para después.',
      codigo: 'std::future<int> f = std::async(calcula);\nint n = f.get();',
    },
    java: {
      como: '`Future` se espera con `get`. `CompletableFuture` deja además encadenar funciones.',
      codigo: 'CompletableFuture<Integer> f = pide();\nf.thenAccept(n -> guarda(n));',
    },
    python: {
      como: 'El de `asyncio` se espera con `await`, y casi nunca se crea a mano. Una tarea es un futuro que además ejecuta una corutina.',
      codigo: 'tarea = asyncio.create_task(pide())\nn = await tarea',
    },
    rust: {
      como: 'Es un rasgo, `Future`, con una función `poll`. No hace nada hasta que alguien le pregunta, y por eso crear uno y no esperarlo no pide nada.',
      codigo: 'let f = pide();      // todavía no ha pedido nada\nlet n = f.await;',
    },
  },
  vecinos: [
    {
      termino: 'continuacion',
      vinculo: 'presupone',
      explicacion: 'Lo que se apunta en él es lo que queda por hacer cuando llegue el valor.',
    },
    {
      termino: 'asincronia',
      vinculo: 'parte-de',
      explicacion: 'Es lo que une la petición con la respuesta.',
    },
  ],
  citas: [
    { recurso: '09-2015-pep-0492-coroutines-async-await', lugar: '«Await Expression»' },
    { recurso: '09-2020-pressler-state-of-loom-part2', lugar: '«Channels»' },
  ],
});
