import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignacion',
  nombre: 'asignación',
  ingles: 'assignment',
  variantes: ['asignaciones', 'operator='],
  necesidad:
    'El jugador pierde una vida y hay que cambiar el número. La variable ya existe y tiene un valor, que va a dejar de tener.',
  definicion:
    'Cambiar el valor de un objeto que ya existe por otro. Con una clase, es una llamada a su función `operator=`, que tiene que ocuparse de lo que el objeto guardaba.',
  frontera:
    'Usa el mismo signo que la [[inicializacion|inicialización]], y con una clase llama a otra función. Un objeto `const` se puede inicializar y no se le puede asignar nada.',
  falsosAmigos: [
    {
      palabra: 'allocation',
      idioma: 'en',
      aclaracion: 'La de memoria es otra cosa, y en este libro se dice «pedir memoria».',
    },
  ],
  lenguajes: {
    c: { como: 'Copia los bytes. A un array no se le puede asignar otro.', codigo: 'vidas = 2;' },
    cpp: { como: 'Devuelve el objeto de la izquierda, y por eso se puede encadenar.', codigo: 'a = b = 5;' },
    java: {
      como: 'Si es un objeto, lo que cambia es a cuál lleva la variable. El objeto de antes no se toca.',
    },
    python: {
      como: 'El nombre pasa a llevar a otro objeto. Vale igual para la primera vez y para las demás.',
    },
    rust: {
      como: 'Destruye el valor de antes y mueve el nuevo a su sitio. Hay que haber escrito `mut`.',
      codigo: 'vidas = 2;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'inicializacion',
      vinculo: 'se-distingue-de',
      explicacion: 'La inicialización pone el primer valor, cuando aún no había nada que cuidar.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.19, párrs. 1 a 3' }],
});
