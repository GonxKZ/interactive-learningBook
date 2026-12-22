import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-de-estados',
  nombre: 'máquina de estados',
  ingles: 'state machine',
  variantes: [
    'state machine',
    'máquinas de estados',
    'finite-state machine',
    'máquina de estados finita',
    'FSM',
  ],
  necesidad:
    'Cuando un sistema reacciona a lo que le llega, una lista de casos escrita en frases se deja alguno. Hace falta una forma de describirlo en la que un caso olvidado se vea.',
  definicion:
    'Descripción de un sistema por los [[estado|estados]] en los que puede estar, aquel en el que empieza y las transiciones que lo llevan de uno a otro según la entrada que recibe. Cada transición tiene una guarda, que dice cuándo se sigue, y puede tener una acción.',
  frontera:
    'Si los estados son finitos se llama máquina de estados finita, y se puede dibujar o escribir en una tabla. Con variables sin tope los estados pueden ser infinitos aunque el dibujo tenga una sola burbuja, y entonces dejan de valer las comprobaciones que consisten en mirarlos todos.',
  falsosAmigos: [
    {
      palabra: 'máquina',
      idioma: 'es',
      aclaracion:
        'La palabra hace pensar en un aparato, y es un modelo. Con ella se describe igual un letrero, un programa, un protocolo de red o un juego de mesa.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§3.3, pp. 48 y 49' },
    { recurso: 'valvano-2014-ebook-c10-fsm', lugar: '§10.4' },
  ],
});
