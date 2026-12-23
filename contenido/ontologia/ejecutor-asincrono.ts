import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecutor-asincrono',
  nombre: 'ejecutor',
  ingles: 'async executor',
  variantes: ['ejecutores', 'ejecutor asíncrono', 'executor', 'async runtime'],
  necesidad:
    'Un futuro de Rust no hace nada si nadie le pregunta. Alguien tiene que guardar los que hay, preguntarles y decidir a cuál le toca.',
  definicion:
    'Un programa que guarda futuros y les pregunta si pueden seguir. Cuando uno dice que no, lo deja aparte hasta que lo avisen y pasa al siguiente.',
  frontera:
    'No sabe nada de la red ni del reloj. Quien espera por ellos y avisa es otra pieza, que casi todas las bibliotecas traen en el mismo paquete.',
  falsosAmigos: [
    {
      palabra: '`Executor`',
      idioma: 'en',
      aclaracion:
        'El de Java reparte funciones entre hilos, y cada una corre hasta el final. El de Rust reparte ratos de una función que se para.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe a mano un bucle con `epoll`.' },
    cpp: { como: 'C++20 tampoco trae uno, y se usa el de una biblioteca.' },
    java: { como: 'Los hilos virtuales tienen su planificador dentro de la máquina virtual.' },
    python: { como: 'Es el bucle de `asyncio`, que se pone en marcha con `asyncio.run`.' },
    rust: { como: 'Se elige una biblioteca. La más usada es Tokio.' },
    cuda: { noExiste: 'Las funciones de la tarjeta no se paran a esperar.' },
  },
  vecinos: [
    {
      termino: 'despertador',
      vinculo: 'presupone',
      explicacion: 'Es como se entera de que a uno de sus futuros vale la pena preguntarle otra vez.',
    },
    {
      termino: 'bucle-de-eventos',
      vinculo: 'se-distingue-de',
      explicacion: 'El bucle espera a que ocurra algo, y el ejecutor hace seguir a quien lo esperaba.',
    },
  ],
  citas: [{ recurso: '10-2026-rust-async-book-print', lugar: '«The runtime»' }],
});
